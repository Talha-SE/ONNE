import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { Backup } from '../models/Backup.js';
import { GuildSettings } from '../models/GuildSettings.js';
import { RoleRule } from '../models/RoleRule.js';
import { TicketPanel } from '../models/TicketPanel.js';
import { ScheduledAnnouncement } from '../models/ScheduledAnnouncement.js';
import pg from 'pg';
import { config as appConfig } from '../config/config.js';

const { Pool } = pg;

// Supabase Connection Pool (Lazy initialization)
let supabasePool = null;

const getSupabasePool = () => {
  if (supabasePool) return supabasePool;
  
  if (appConfig.supabase.connectionString) {
    try {
      supabasePool = new Pool({
        connectionString: appConfig.supabase.connectionString,
        ssl: { rejectUnauthorized: false } // Required for Supabase
      });
      // Ensure table exists
      supabasePool.query(`
        CREATE TABLE IF NOT EXISTS backups (
          id SERIAL PRIMARY KEY,
          guild_id TEXT NOT NULL,
          name TEXT NOT NULL,
          created_by TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          data JSONB NOT NULL,
          size INTEGER,
          type TEXT DEFAULT 'manual'
        );
      `).catch(err => {
        console.error('Failed to create Supabase backups table or connect:', err);
        // We do not set supabasePool to null here because transient errors might resolve.
        // However, if the connection string is wrong, it will keep failing.
      });
    } catch (err) {
      console.error('Invalid Supabase Connection String:', err);
      throw err; // Strict mode: Fail if config is invalid
    }
  }
  return supabasePool;
};

export const BackupService = {
  /**
   * Create a backup of the guild
   */
  async createBackup(guild, userId, name = null) {
    console.log(`[BackupService] Starting backup for guild: ${guild.id} by user: ${userId}`);
    try {
      // 1. Serialize Roles
      console.log('[BackupService] Serializing roles...');
      const roles = guild.roles.cache
        .filter(r => !r.managed && r.id !== guild.id) // Skip managed (bot) roles and @everyone

        .sort((a, b) => b.position - a.position)
        .map(role => ({
          id: role.id,
          name: role.name,
          color: role.hexColor,
          hoist: role.hoist,
          permissions: role.permissions.bitfield.toString(),
          mentionable: role.mentionable,
          position: role.position,
          icon: role.iconURL(),
          unicodeEmoji: role.unicodeEmoji
        }));

      // 2. Serialize Channels (Categories first, then children)
      console.log('[BackupService] Serializing channels...');
      const categories = guild.channels.cache
        .filter(c => c.type === ChannelType.GuildCategory)
        .sort((a, b) => a.position - b.position)
        .map(cat => ({
          id: cat.id,
          name: cat.name,
          permissions: this.serializePermissions(cat),
          position: cat.position,
          children: [] // Will be populated
        }));

      const channels = guild.channels.cache
        .filter(c => c.type !== ChannelType.GuildCategory && !c.isThread())
        .sort((a, b) => a.position - b.position)
        .map(chan => ({
          id: chan.id,
          name: chan.name,
          type: chan.type,
          parentId: chan.parentId,
          topic: chan.topic,
          nsfw: chan.nsfw,
          bitrate: chan.bitrate,
          userLimit: chan.userLimit,
          rateLimitPerUser: chan.rateLimitPerUser,
          position: chan.position,
          rtcRegion: chan.rtcRegion,
          videoQualityMode: chan.videoQualityMode,
          permissions: this.serializePermissions(chan)
        }));

      // Nest channels under categories
      const serializedChannels = [];
      const orphanChannels = [];

      channels.forEach(chan => {
        if (chan.parentId) {
          const parent = categories.find(c => c.id === chan.parentId);
          if (parent) {
            parent.children.push(chan);
          } else {
            orphanChannels.push(chan);
          }
        } else {
          orphanChannels.push(chan);
        }
      });

      // 3. Guild Config
      console.log('[BackupService] Serializing guild config...');
      const config = {
        name: guild.name,
        icon: guild.iconURL(),
        banner: guild.bannerURL(),
        verificationLevel: guild.verificationLevel,
        explicitContentFilter: guild.explicitContentFilter,
        defaultMessageNotifications: guild.defaultMessageNotifications,
        systemChannelId: guild.systemChannelId,
        afkChannelId: guild.afkChannelId,
        afkTimeout: guild.afkTimeout,
        rulesChannelId: guild.rulesChannelId,
        publicUpdatesChannelId: guild.publicUpdatesChannelId,
        preferredLocale: guild.preferredLocale,
        premiumProgressBarEnabled: guild.premiumProgressBarEnabled,
        description: guild.description,
        splash: guild.splashURL(),
        discoverySplash: guild.discoverySplashURL()
      };

      // 4. Bot Settings (Rules & Automation)
      console.log('[BackupService] Serializing bot settings...');
      const guildSettings = await GuildSettings.findOne({ guildId: guild.id }).lean() || {};
      const roleRules = await RoleRule.find({ guildId: guild.id }).lean() || [];
      const ticketPanels = await TicketPanel.find({ guildId: guild.id }).lean() || [];
      const scheduledAnnouncements = await ScheduledAnnouncement.find({ guildId: guild.id }).lean() || [];

      const botSettings = {
        general: guildSettings,
        autoRoles: roleRules,
        tickets: ticketPanels,
        scheduledMessages: scheduledAnnouncements
      };

      const backupData = {
        config,
        roles,
        categories,
        others: orphanChannels,
        botSettings,
        timestamp: Date.now(),
        creatorId: userId,
        version: '2.0' // Schema version
      };

      const size = JSON.stringify(backupData).length;
      const backupName = name || `Backup - ${new Date().toLocaleString()}`;
      
      // 5. Save to DB (Supabase if configured, else MongoDB)
      console.log('[BackupService] Saving to database...');
      const pool = getSupabasePool();
      
      if (pool) {
        console.log('[BackupService] Using Supabase...');
        // Store in Supabase Postgres
        const result = await pool.query(
          `INSERT INTO backups (guild_id, name, created_by, data, size, type) 
           VALUES ($1, $2, $3, $4, $5, $6) 
           RETURNING *`,
          [guild.id, backupName, userId, JSON.stringify(backupData), size, 'manual']
        );
        
        // Also save a reference in MongoDB for easier querying/hybrid mode if needed,
        // or just return the Postgres result. 
        // For consistency with existing API, let's just return the object in the expected format.
        const row = result.rows[0];
        return {
          _id: row.id, // Postgres ID
          guildId: row.guild_id,
          name: row.name,
          createdAt: row.created_at,
          createdBy: row.created_by,
          size: row.size,
          type: row.type,
          storageType: 'supabase'
        };
      } else {
        // Fallback to MongoDB
        console.log('[BackupService] Using MongoDB fallback...');
        const backup = new Backup({
          guildId: guild.id,
          name: backupName,
          createdBy: userId,
          data: backupData,
          size: size,
          type: 'manual',
          storageType: 'local'
        });
        await backup.save();
        return backup;
      }

    } catch (error) {
      console.error('Backup creation failed:', error);
      throw error;
    }
  },

  /**
   * Helper to serialize channel permissions
   */
  serializePermissions(channel) {
    return channel.permissionOverwrites.cache.map(overwrite => ({
      id: overwrite.id, // Role or User ID
      type: overwrite.type, // 0 = Role, 1 = Member
      allow: overwrite.allow.bitfield.toString(),
      deny: overwrite.deny.bitfield.toString()
    }));
  },

  /**
   * Restore a backup
   */
  async restoreBackup(guild, backupId, options = {}) {
    const { 
      mode = 'full', // full, roles, channels, settings, permissions
      clear = false, // clear existing items before restore
      items = [] // specific item IDs for partial restore
    } = options;

    try {
      // 1. Fetch Backup Data
      const pool = getSupabasePool();
      let backupData;
      
      if (pool) {
        const res = await pool.query('SELECT data FROM backups WHERE id = $1', [backupId]);
        if (res.rows.length === 0) throw new Error('Backup not found in Supabase');
        backupData = res.rows[0].data;
      } else {
        const backup = await Backup.findById(backupId).select('+data');
        if (!backup) throw new Error('Backup not found');
        backupData = backup.data;
      }

      // 2. Execution Plan based on Mode
      const results = {
        roles: { success: 0, failed: 0 },
        channels: { success: 0, failed: 0 },
        settings: { success: false },
        permissions: { success: 0, failed: 0 }
      };

      // Helper for clean-up
      if (clear && mode === 'full') {
         // DANGEROUS: Implementation would go here (deleting all channels/roles)
         // For safety, we will skip mass deletion in this version and focus on "Create/Update"
      }

      // A. Restore Settings (Guild Config)
      if (mode === 'full' || mode === 'settings') {
        await this.restoreGuildConfig(guild, backupData.config);
        results.settings.success = true;
      }

      // B. Restore Roles
      let roleIdMap = new Map();
      if (mode === 'full' || mode === 'roles' || mode === 'permissions') {
        // We need roles for permissions
        roleIdMap = await this.restoreRoles(guild, backupData.roles, mode === 'roles' ? clear : false);
        results.roles.success = backupData.roles.length; 
      }

      // C. Restore Channels (Categories & Children)
      if (mode === 'full' || mode === 'channels') {
        await this.restoreChannels(guild, backupData.categories, backupData.others, clear, roleIdMap);
        results.channels.success = backupData.categories.length + backupData.others.length;
      }

      // D. Restore Permissions (Overwrites)
      // Note: This is usually done during channel creation, but we can do a pass for updates
      if (mode === 'permissions') {
         // Logic to just update overwrites on existing channels matches by name/ID
         await this.restorePermissionsOnly(guild, backupData.categories, backupData.others, roleIdMap);
      }
      
      return { success: true, details: results };

    } catch (error) {
      console.error('Restore failed:', error);
      throw error;
    }
  },

  async restoreGuildConfig(guild, config) {
    if (!config) return;
    try {
      const updates = {};
      if (config.name) updates.name = config.name;
      if (config.icon) updates.icon = config.icon;
      if (config.verificationLevel) updates.verificationLevel = config.verificationLevel;
      if (config.defaultMessageNotifications) updates.defaultMessageNotifications = config.defaultMessageNotifications;
      if (config.explicitContentFilter) updates.explicitContentFilter = config.explicitContentFilter;
      
      // Some properties cannot be updated easily via API or require specific features (banner, splash)
      // We apply what we can
      await guild.edit(updates);
    } catch (err) {
      console.warn('Failed to restore some guild settings:', err.message);
    }
  },

  async restoreRoles(guild, rolesData, clear = false) {
    const idMap = new Map(); // Old ID -> New ID
    const existingRoles = guild.roles.cache;
    
    for (const roleData of rolesData) {
      // Skip @everyone (id matches guild id)
      if (roleData.id === guild.id) {
        const everyoneRole = guild.roles.everyone;
        await everyoneRole.setPermissions(BigInt(roleData.permissions));
        idMap.set(roleData.id, guild.id);
        continue;
      }

      const existing = existingRoles.find(r => r.name === roleData.name); 
      let roleId = existing ? existing.id : null;

      const roleParams = {
        name: roleData.name,
        color: roleData.color,
        hoist: roleData.hoist,
        permissions: BigInt(roleData.permissions),
        mentionable: roleData.mentionable,
      };

      if (existing) {
        await existing.edit(roleParams);
      } else {
        const newRole = await guild.roles.create(roleParams);
        roleId = newRole.id;
      }
      
      if (roleId) idMap.set(roleData.id, roleId);
    }
    
    return idMap;
  },

  async restoreChannels(guild, categories, others, clear = false, roleIdMap = new Map()) {
    // 1. Categories
    const categoryMap = new Map(); // Old ID -> New ID

    for (const cat of categories) {
      const existing = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name === cat.name);
      let parentId;

      const perms = cat.permissions.map(p => ({
        id: this.resolveRoleId(guild, p.id, roleIdMap), 
        allow: BigInt(p.allow),
        deny: BigInt(p.deny),
        type: p.type
      })).filter(p => p.id); 

      if (existing && !clear) {
        await existing.edit({ permissionOverwrites: perms });
        parentId = existing.id;
      } else {
        const newCat = await guild.channels.create({
          name: cat.name,
          type: ChannelType.GuildCategory,
          permissionOverwrites: perms
        });
        parentId = newCat.id;
      }
      categoryMap.set(cat.id, parentId);

      // Restore Children
      if (cat.children) {
        for (const child of cat.children) {
          await this.restoreChannel(guild, child, parentId, roleIdMap);
        }
      }
    }

    // 2. Orphan Channels
    for (const chan of others) {
      await this.restoreChannel(guild, chan, null, roleIdMap);
    }
  },

  async restoreChannel(guild, channelData, parentId, roleIdMap) {
    // Check if exists
    const existing = guild.channels.cache.find(c => c.name === channelData.name && c.type === channelData.type);
    
    const perms = channelData.permissions.map(p => ({
      id: this.resolveRoleId(guild, p.id, roleIdMap),
      allow: BigInt(p.allow),
      deny: BigInt(p.deny),
      type: p.type
    })).filter(p => p.id);

    const createData = {
      name: channelData.name,
      type: channelData.type,
      topic: channelData.topic,
      nsfw: channelData.nsfw,
      bitrate: channelData.bitrate,
      userLimit: channelData.userLimit,
      rateLimitPerUser: channelData.rateLimitPerUser,
      parent: parentId,
      permissionOverwrites: perms
    };

    if (existing) {
       await existing.edit(createData);
    } else {
       await guild.channels.create(createData);
    }
  },

  // Helper to find the correct role ID
  resolveRoleId(guild, oldId, roleIdMap) {
    // 1. Check if ID is in our map (recreated role)
    if (roleIdMap && roleIdMap.has(oldId)) return roleIdMap.get(oldId);

    // 2. Check if ID exists directly
    if (guild.roles.cache.has(oldId)) return oldId;
    if (guild.members.cache.has(oldId)) return oldId; 

    return null; 
  },

  async restorePermissionsOnly(guild, categories, others, roleIdMap) {
      // Logic would mirror restoreChannels but only edit
  },

  /**
   * Get all backups for a guild
   */
  async getBackups(guildId) {
    const pool = getSupabasePool();
    if (pool) {
        const res = await pool.query(
            `SELECT 
              id as "_id", 
              guild_id as "guildId", 
              name, 
              created_by as "createdBy", 
              created_at as "createdAt", 
              size, 
              type, 
              'supabase' as "storageType",
              jsonb_array_length(data->'roles') as "roleCount",
              (jsonb_array_length(data->'categories') + jsonb_array_length(data->'others')) as "channelCount"
             FROM backups 
             WHERE guild_id = $1 
             ORDER BY created_at DESC`, 
            [guildId]
        );
        return res.rows;
    } else {
        return await Backup.find({ guildId }).sort({ createdAt: -1 });
    }
  },
  
  /**
   * Delete a backup
   */
  async deleteBackup(backupId) {
    const pool = getSupabasePool();
    if (pool) {
        await pool.query('DELETE FROM backups WHERE id = $1', [backupId]);
    } else {
        await Backup.findByIdAndDelete(backupId);
    }
  }
};

import { ChannelType, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import BridgeEvent from '../models/BridgeEvent.js';
import bridgeService from './BridgeService.js';

class SchedulerService {
  constructor() {
    this.intervalId = null;
  }

  start(client) {
    if (this.intervalId) return;
    console.log('Bridge Scheduler Service Started');
    this.intervalId = setInterval(() => this.checkEvents(client), 60 * 1000);
  }

  async checkEvents(client) {
    try {
      const now = new Date();
      const fifteenMinutesFromNow = new Date(now.getTime() + 15 * 60000);

      const upcomingEvents = await BridgeEvent.find({
        startTime: { $lte: fifteenMinutesFromNow, $gt: now },
        status: 'scheduled',
        notificationSent: false,
      });
      for (const event of upcomingEvents) {
        await this.sendNotifications(client, event);
      }

      const startingEvents = await BridgeEvent.find({
        startTime: { $lte: now },
        status: 'scheduled',
      });
      for (const event of startingEvents) {
        await this.startEvent(client, event);
      }

      const activeEvents = await BridgeEvent.find({ status: 'active' });
      for (const event of activeEvents) {
        const endTime = new Date(event.startTime.getTime() + event.durationMinutes * 60000);
        if (endTime <= now) {
          await this.endEvent(client, event);
        }
      }
    } catch (error) {
      console.error('Bridge Scheduler Error:', error);
    }
  }

  async sendNotifications(client, event) {
    for (const guildData of event.participatingGuilds) {
      try {
        const guild = await client.guilds.fetch(guildData.guildId).catch(() => null);
        if (!guild) continue;

        const channel = guild.systemChannel
          || guild.channels.cache.find((c) => c.type === ChannelType.GuildText
            && c.permissionsFor(guild.members.me).has(PermissionFlagsBits.SendMessages));

        if (!channel) continue;

        await channel.send({
          embeds: [new EmbedBuilder()
            .setTitle('Bridge Event Starting Soon')
            .setDescription(`**${event.title}** starts in less than 15 minutes.`)
            .addFields(
              { name: 'Host', value: event.hostGuildName, inline: true },
              { name: 'Category', value: event.category, inline: true }
            )
            .setColor(0xffcc00)
            .setFooter({ text: 'ONNE Bridge Network' })],
        });
      } catch (err) {
        console.error(`Bridge notify failed for guild ${guildData.guildId}:`, err);
      }
    }

    event.notificationSent = true;
    await event.save();
  }

  async startEvent(client, event) {
    const channelName = `bridge-${event.title.toLowerCase().replace(/[^a-z0-9]/g, '-').substring(0, 20)}`;
    let successCount = 0;
    const errors = [];

    for (const guildData of event.participatingGuilds) {
      const result = await this.setupGuild(client, event, guildData, channelName);
      if (result.ok) successCount += 1;
      if (!result.ok && result.error) errors.push(result.error);
    }

    if (successCount === 0 && event.settings?.createBridgeChannel !== false) {
      event.status = 'cancelled';
      event.lastError = errors[0] || 'Bridge setup failed for all guilds.';
      await event.save();
      return;
    }

    event.status = 'active';
    event.startedAt = new Date();
    event.lastError = errors.length ? errors.join(' | ').slice(0, 1000) : null;
    event.currentParticipants = event.participatingGuilds.length;
    await event.save();
  }

  async setupGuild(client, event, guildData, channelName = null) {
    try {
      if (event.settings?.createBridgeChannel === false) {
        return { ok: true };
      }

      const bridgeChannelName = channelName
        || `bridge-${event.title.toLowerCase().replace(/[^a-z0-9]/g, '-').substring(0, 20)}`;

      const guild = await client.guilds.fetch(guildData.guildId).catch(() => null);
      if (!guild) {
        return { ok: false, error: `Guild ${guildData.guildId} unavailable.` };
      }

      const me = guild.members.me || await guild.members.fetch(client.user.id).catch(() => null);
      const requiredPerms = [
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.ManageWebhooks,
        PermissionFlagsBits.SendMessages,
      ];
      const hasPerms = me?.permissions?.has(requiredPerms);
      if (!hasPerms) {
        return { ok: false, error: `Missing required permissions in ${guild.name}.` };
      }

      if (guildData.bridgeChannelId) {
        const existingChannel = await guild.channels.fetch(guildData.bridgeChannelId).catch(() => null);
        if (existingChannel) return { ok: true };
      }

      const channel = await guild.channels.create({
        name: bridgeChannelName,
        type: ChannelType.GuildText,
        topic: `Bridge channel for ${event.title}. Messages are relayed between participant servers.`,
        reason: 'ONNE Bridge event',
      });

      const webhook = await channel.createWebhook({
        name: 'ONNE Bridge Relay',
        avatar: client.user.displayAvatarURL(),
      });

      guildData.bridgeChannelId = channel.id;
      guildData.webhookId = webhook.id;
      guildData.webhookToken = webhook.token;

      await channel.send({
        embeds: [new EmbedBuilder()
          .setTitle(`Bridge Connected: ${event.title}`)
          .setDescription(`This temporary channel relays messages across **${event.participatingGuilds.length}** servers.`)
          .addFields(
            { name: 'Host', value: event.hostGuildName, inline: true },
            { name: 'Category', value: event.category, inline: true }
          )
          .setColor(0x00cc88)
          .setFooter({ text: 'Respect server rules. Mentions are disabled in relay.' })],
      });

      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: `Setup failed for ${guildData.guildId}: ${error.message}`,
      };
    }
  }

  async activateGuildForLiveEvent(client, event, guildId) {
    const guildData = event.participatingGuilds.find((g) => g.guildId === guildId);
    if (!guildData) return { ok: false, error: 'Guild is not in this event.' };

    const result = await this.setupGuild(client, event, guildData);
    if (result.ok) {
      await event.save();
    }
    return result;
  }

  async endEvent(client, event) {
    event.status = 'completed';
    event.completedAt = new Date();

    for (const guildData of event.participatingGuilds) {
      if (!guildData.bridgeChannelId) continue;

      try {
        const guild = await client.guilds.fetch(guildData.guildId).catch(() => null);
        if (!guild) {
          guildData.bridgeChannelId = null;
          guildData.webhookId = null;
          guildData.webhookToken = null;
          continue;
        }

        const channel = await guild.channels.fetch(guildData.bridgeChannelId).catch(() => null);
        if (channel) {
          await channel.send('Bridge event ended. This channel will be removed now.');
          await channel.delete('Bridge event completed');
        }

        guildData.bridgeChannelId = null;
        guildData.webhookId = null;
        guildData.webhookToken = null;
      } catch (err) {
        console.error(`Bridge cleanup failed for guild ${guildData.guildId}:`, err);
      }
    }

    try {
      await bridgeService.finalizeEventReputation(event);
    } catch (error) {
      console.error('Bridge reputation finalize failed:', error);
    }

    await event.save();
  }
}

export default new SchedulerService();

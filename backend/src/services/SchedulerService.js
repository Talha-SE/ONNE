import { ChannelType, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import BridgeEvent from '../models/BridgeEvent.js';

class SchedulerService {
  start(client) {
    console.log('⏰ Scheduler Service Started');
    // Check every minute
    setInterval(() => this.checkEvents(client), 60 * 1000);
  }

  async checkEvents(client) {
    try {
      const now = new Date();
      
      // 1. Notify for upcoming events (15 mins before)
      const fifteenMinutesFromNow = new Date(now.getTime() + 15 * 60000);
      const upcomingEvents = await BridgeEvent.find({
        startTime: { $lte: fifteenMinutesFromNow, $gt: now },
        status: 'scheduled',
        notificationSent: false
      });

      for (const event of upcomingEvents) {
        await this.sendNotifications(client, event);
      }

      // 2. Start events (Create Channels)
      const startingEvents = await BridgeEvent.find({
        startTime: { $lte: now },
        status: 'scheduled'
      });

      for (const event of startingEvents) {
        await this.startEvent(client, event);
      }

      // 3. End events (Delete Channels)
      // Find active events where startTime + duration < now
      // Note: MongoDB aggregation might be better, but loop is fine for MVP
      const activeEvents = await BridgeEvent.find({ status: 'active' });
      for (const event of activeEvents) {
        const endTime = new Date(event.startTime.getTime() + event.durationMinutes * 60000);
        if (endTime <= now) {
          await this.endEvent(client, event);
        }
      }

    } catch (error) {
      console.error('Scheduler Error:', error);
    }
  }

  async sendNotifications(client, event) {
    console.log(`🔔 Notifying participants for event: ${event.title}`);
    
    for (const guildData of event.participatingGuilds) {
      try {
        const guild = await client.guilds.fetch(guildData.guildId).catch(() => null);
        if (!guild) continue;

        const channel = guild.systemChannel || 
                        guild.channels.cache.find(c => c.type === ChannelType.GuildText && c.permissionsFor(guild.members.me).has(PermissionFlagsBits.SendMessages));

        if (channel) {
          await channel.send({
            embeds: [new EmbedBuilder()
              .setTitle('🔔 Event Starting Soon!')
              .setDescription(`**${event.title}** is starting in less than 15 minutes!`)
              .addFields(
                { name: 'Host', value: event.hostGuildName, inline: true },
                { name: 'Category', value: event.category, inline: true }
              )
              .setColor(0xffcc00)
              .setFooter({ text: 'Cross-Server Bridge' })
            ]
          });
        }
      } catch (err) {
        console.error(`Failed to notify guild ${guildData.guildId}:`, err);
      }
    }

    event.notificationSent = true;
    await event.save();
  }

  async startEvent(client, event) {
    console.log(`🚀 Starting event: ${event.title}`);
    
    const channelName = `bridge-${event.title.toLowerCase().replace(/[^a-z0-9]/g, '-').substring(0, 20)}`;
    
    // Update status first to prevent double-processing
    event.status = 'active';
    await event.save();

    for (const guildData of event.participatingGuilds) {
      await this.setupGuild(client, event, guildData, channelName);
    }
    await event.save();
  }

  async setupGuild(client, event, guildData, channelName = null) {
    try {
      if (!channelName) {
        channelName = `bridge-${event.title.toLowerCase().replace(/[^a-z0-9]/g, '-').substring(0, 20)}`;
      }

      const guild = await client.guilds.fetch(guildData.guildId).catch(() => null);
      if (!guild) {
        console.log(`Guild ${guildData.guildId} not found or bot kicked.`);
        return;
      }

      // Check if channel already exists (idempotency)
      if (guildData.bridgeChannelId) {
        const existingChannel = await guild.channels.fetch(guildData.bridgeChannelId).catch(() => null);
        if (existingChannel) return; // Already setup
      }

      const channel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        topic: `🌐 Bridge Channel for ${event.title}. Messages here are shared with other servers!`,
        reason: 'Cross-Server Bridge Event'
      });

      const webhook = await channel.createWebhook({
        name: 'Bridge Relay',
        avatar: client.user.displayAvatarURL(),
      });

      // Update the specific guild data in the event
      // Note: We need to update the event document in the database
      // If this is called from startEvent loop, we are updating the in-memory object which is saved later
      // If called individually (late join), we should save immediately
      
      guildData.bridgeChannelId = channel.id;
      guildData.webhookId = webhook.id;
      guildData.webhookToken = webhook.token;

      // Send welcome message
      await channel.send({
        embeds: [new EmbedBuilder()
          .setTitle(`🌐 Bridge Connected: ${event.title}`)
          .setDescription(`This channel is now connected to **${event.participatingGuilds.length - 1} other servers**.\nMessages sent here will be relayed to all participants.`)
          .addFields(
            { name: 'Host', value: event.hostGuildName, inline: true },
            { name: 'Category', value: event.category, inline: true }
          )
          .setColor(0x00ff00)
          .setFooter({ text: 'Be respectful. Moderation rules apply.' })
        ]
      });

      console.log(`✅ Setup bridge for guild ${guild.name} (${guild.id})`);

    } catch (error) {
      console.error(`Failed to setup bridge for guild ${guildData.guildId}:`, error);
    }
  }

  async endEvent(client, event) {
    console.log(`🏁 Ending event: ${event.title}`);

    event.status = 'completed';
    await event.save();

    for (const guildData of event.participatingGuilds) {
      if (!guildData.bridgeChannelId) continue;

      try {
        const guild = await client.guilds.fetch(guildData.guildId).catch(() => null);
        if (!guild) continue;

        const channel = await guild.channels.fetch(guildData.bridgeChannelId).catch(() => null);
        if (channel) {
          await channel.send('🛑 **Event Ended.** This channel will be deleted in 1 minute.');
          
          // Delete after delay
          setTimeout(async () => {
            try {
              await channel.delete('Event Ended');
            } catch (e) {
              console.error(`Failed to delete channel ${channel.id}:`, e);
            }
          }, 60000);
        }
      } catch (err) {
        console.error(`Failed to cleanup guild ${guildData.guildId}:`, err);
      }
    }
  }
}

export default new SchedulerService();

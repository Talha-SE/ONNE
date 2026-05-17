import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import bridgeService from '../../services/BridgeService.js';
import schedulerService from '../../services/SchedulerService.js';
import { BRIDGE_AUDIENCE_SIZES, BRIDGE_CATEGORIES, BRIDGE_EVENT_LIMITS } from '../../config/bridge.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { getFeatureAccess } from '../../services/planService.js';
import { getGuildSettingsFull } from '../../services/cacheService.js';

export const data = new SlashCommandBuilder()
  .setName('bridge')
  .setDescription('Manage Cross-Server Bridge events and settings')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand(subcommand =>
    subcommand
      .setName('profile')
      .setDescription('View your server\'s bridge profile')
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('opt-in')
      .setDescription('Join the Cross-Server Bridge network')
      .addStringOption(option =>
        option.setName('category')
          .setDescription('Server category (Gaming, Tech, etc.)')
          .setRequired(true)
          .addChoices(...BRIDGE_CATEGORIES.map((category) => ({ name: category, value: category })))
      )
      .addStringOption(option =>
        option.setName('size')
          .setDescription('Audience size')
          .setRequired(true)
          .addChoices(...BRIDGE_AUDIENCE_SIZES.map((size) => ({ name: size, value: size })))
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('events')
      .setDescription('List upcoming cross-server events')
      .addStringOption(option =>
        option.setName('category')
          .setDescription('Filter by category')
          .setRequired(false)
          .addChoices(...BRIDGE_CATEGORIES.map((category) => ({ name: category, value: category })))
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('join')
      .setDescription('Join a cross-server event')
      .addStringOption(option =>
        option.setName('event_id')
          .setDescription('The ID of the event to join')
          .setRequired(true)
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('create')
      .setDescription('Create a new cross-server event')
      .addStringOption(option =>
        option.setName('title')
          .setDescription('Event title')
          .setRequired(true)
          .setMaxLength(100)
      )
      .addStringOption(option =>
        option.setName('description')
          .setDescription('Event description')
          .setRequired(true)
          .setMaxLength(2000)
      )
      .addStringOption(option =>
        option.setName('category')
          .setDescription('Event category')
          .setRequired(true)
          .addChoices(...BRIDGE_CATEGORIES.map((category) => ({ name: category, value: category })))
      )
      .addIntegerOption(option =>
        option.setName('duration')
          .setDescription('Duration in minutes (min 15)')
          .setRequired(true)
          .setMinValue(BRIDGE_EVENT_LIMITS.minDurationMinutes)
          .setMaxValue(BRIDGE_EVENT_LIMITS.maxDurationMinutes)
      )
      .addIntegerOption(option =>
        option.setName('starts_in')
          .setDescription('Starts in X minutes')
          .setRequired(true)
          .setMinValue(1)
      )
      .addIntegerOption(option =>
        option.setName('max_participants')
          .setDescription('Max number of participating servers')
          .setRequired(true)
          .setMinValue(2)
          .setMaxValue(50)
      )
  );

export async function execute(interaction) {
  const subcommand = interaction.options.getSubcommand();
  const guildId = interaction.guild.id;
  const guildName = interaction.guild.name;

  try {
    let settings = await getGuildSettingsFull(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
    }

    const bridgeAccess = getFeatureAccess(settings, 'bridge');
    if (!bridgeAccess.allowed) {
      await interaction.reply({
        content: `Cross-Server Bridge is locked for your current plan. Required plan: **${bridgeAccess.requiredPlan.toUpperCase()}**. Upgrade: /pricing`,
        ephemeral: true
      });
      return;
    }

    if (subcommand === 'profile') {
      await handleProfile(interaction, guildId);
    } else if (subcommand === 'opt-in') {
      await handleOptIn(interaction, guildId, guildName);
    } else if (subcommand === 'events') {
      await handleListEvents(interaction, guildId);
    } else if (subcommand === 'join') {
      await handleJoinEvent(interaction, guildId, guildName);
    } else if (subcommand === 'create') {
      await handleCreateEvent(interaction, guildId, guildName);
    }
  } catch (error) {
    console.error('Bridge Command Error:', error);
    await interaction.reply({ 
      content: '❌ An error occurred while processing your request.', 
      ephemeral: true 
    });
  }
}

async function handleProfile(interaction, guildId) {
  await interaction.deferReply({ ephemeral: true });
  const profile = await bridgeService.getProfile(guildId);

  if (!profile) {
    return interaction.editReply({
      content: '❌ This server is not opted into the Cross-Server Bridge network yet. Use `/bridge opt-in` to join!'
    });
  }

  const embed = new EmbedBuilder()
    .setTitle('🌐 Bridge Profile')
    .addFields(
        { name: 'Category', value: profile.category, inline: true },
        { name: 'Audience Size', value: profile.audienceSize, inline: true },
        { name: 'Trust Score', value: profile.trustScore?.toString() || '100', inline: true },
        { name: 'Events Hosted', value: profile.stats?.eventsHosted?.toString() || '0', inline: true },
        { name: 'Events Joined', value: profile.stats?.eventsJoined?.toString() || '0', inline: true }
    )
    .setColor(0x5865f2);

  await interaction.editReply({ embeds: [embed] });
}

async function handleOptIn(interaction, guildId, guildName) {
    await interaction.deferReply({ ephemeral: true });
    
    const category = interaction.options.getString('category');
    const size = interaction.options.getString('size');

    try {
        await bridgeService.optIn(guildId, { category, audienceSize: size });
        await interaction.editReply({
            content: `✅ **Success!** Your server is now part of the **${category}** bridge network.`
        });
    } catch (error) {
        console.error('Opt-In Error:', error);
        await interaction.editReply({ content: '❌ Failed to opt-in.' });
    }
}

async function handleListEvents(interaction, guildId) {
    await interaction.deferReply({ ephemeral: true });
    const category = interaction.options.getString('category');

    try {
        const events = await bridgeService.getEvents(guildId, { category });
        
        if (!events || events.length === 0) {
            return interaction.editReply({ content: '📅 No upcoming events found.' });
        }

        const embed = new EmbedBuilder()
            .setTitle(category ? `📅 Upcoming ${category} Events` : '📅 Upcoming Bridge Events')
            .setColor(0x0099ff);

        events.slice(0, 10).forEach(event => {
            embed.addFields({
                name: `${event.title} (ID: ${event._id})`,
                value: `**Host:** ${event.hostGuildName}\n**Starts:** <t:${Math.floor(new Date(event.startTime).getTime() / 1000)}:R>\n**Participants:** ${event.participatingGuilds.length}/${event.maxParticipants}`
            });
        });

        await interaction.editReply({ embeds: [embed] });
    } catch (error) {
        console.error('List Events Error:', error);
        await interaction.editReply({ content: '❌ Failed to list events.' });
    }
}

async function handleJoinEvent(interaction, guildId, guildName) {
  const eventId = interaction.options.getString('event_id');

  try {
    const event = await bridgeService.joinEvent(guildId, eventId);

    let message = `✅ Successfully joined **${event.title}**!`;

    if (event.status === 'active') {
      const guildData = event.participatingGuilds.find(g => g.guildId === guildId);
      if (guildData) {
        await schedulerService.activateGuildForLiveEvent(interaction.client, event, guildId);
        message += `\n\n🚀 **Event is LIVE!** A bridge channel has been created for you.`;
      }
    } else {
      message += `\nYou will be notified when it starts.`;
    }

    await interaction.editReply({ content: message });

  } catch (error) {
    console.error('Join Event Error:', error);
    let msg = '❌ Failed to join event.';
    
    if (error.message.includes('full')) msg = '❌ This event is full.';
    if (error.message.includes('Already joined')) msg = '⚠️ Your server has already joined this event.';
    if (error.message.includes('not found')) msg = '❌ Event not found.';
    
    await interaction.editReply({ content: msg });
  }
}

async function handleCreateEvent(interaction, guildId, guildName) {
  await interaction.deferReply({ ephemeral: true });

  const title = interaction.options.getString('title');
  const description = interaction.options.getString('description');
  const category = interaction.options.getString('category');
  const durationMinutes = interaction.options.getInteger('duration');
  const startsInMinutes = interaction.options.getInteger('starts_in');
  const maxParticipants = interaction.options.getInteger('max_participants');

  // Calculate start time
  const startTime = new Date(Date.now() + startsInMinutes * 60000);

  try {
    const event = await bridgeService.createEvent(guildId, {
      title,
      description,
      category,
      durationMinutes,
      startTime,
      maxParticipants,
      settings: {
        isPublic: true,
        createBridgeChannel: true
      }
    });

    await interaction.editReply({
      embeds: [new EmbedBuilder()
        .setTitle('🎉 Bridge Event Created!')
        .setDescription(`**${event.title}** has been scheduled.`)
        .addFields(
          { name: 'ID', value: `\`${event._id}\``, inline: true },
          { name: 'Category', value: event.category, inline: true },
          { name: 'Starts In', value: `${startsInMinutes} minutes`, inline: true },
          { name: 'Duration', value: `${durationMinutes} minutes`, inline: true }
        )
        .setColor(0x00ff00)
        .setFooter({ text: 'Share the Event ID with other server owners to join!' })
      ]
    });

  } catch (error) {
    console.error('Create Event Error:', error);
    await interaction.editReply({
      content: '❌ Failed to create event. Make sure you have opted-in to the bridge network first (`/bridge opt-in`).'
    });
  }
}

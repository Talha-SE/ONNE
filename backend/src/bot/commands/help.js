import { SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('Get help with ONNE commands');

export async function execute(interaction) {
  await interaction.reply({
    embeds: [{
      title: '🤖 ONNE Help',
      description: 'A smart Discord bot with AI-powered moderation and analytics.',
      color: 0x5865f2,
      fields: [
        {
          name: '⚙️ /setup',
          value: '**Configure bot features**\n• `/setup welcome` - Set welcome messages\n• `/setup autorole` - Add auto-roles\n• `/setup toxicity` - Configure toxicity detection',
        },
        {
          name: '🛡️ /moderation',
          value: '**AI-powered moderation (Mistral AI)**\n• `/moderation setchannel` - Configure per-channel settings\n• `/moderation viewchannel` - View channel settings\n• `/moderation toggle` - Enable/disable moderation\n• `/moderation list` - List all configured channels',
        },
        {
          name: '📝 /appeal',
          value: 'Appeal a moderation action if you believe it was incorrect.',
        },
        {
          name: '👮 /reviewappeal',
          value: '**Moderators only** - Review and process user appeals.',
        },
        {
          name: '📊 /stats',
          value: 'View detailed server statistics including active users and dead channels.',
        },
        {
          name: '🌐 Dashboard',
          value: 'Visit the web dashboard for advanced management and analytics.',
        },
        {
          name: '✨ Features',
          value: '• Welcome messages with auto-roles\n• AI rewrite suggestions (Mistral AI)\n• Per-channel moderation styles\n• Appeals system for users\n• Active user tracking\n• Dead channel detection\n• Modern web dashboard',
        },
      ],
      footer: {
        text: 'ONNE | Powered by Mistral AI',
      },
      timestamp: new Date(),
    }],
    ephemeral: true,
  });
}

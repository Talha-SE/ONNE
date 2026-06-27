import { SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('Get help with Saya commands');

export async function execute(interaction) {
  await interaction.reply({
    embeds: [{
      title: 'ðŸŒ¸ Saya Help',
      description: 'A smart Discord bot with AI-powered moderation and analytics.',
      color: 0x5865f2,
      fields: [
        {
          name: 'âš™ï¸ /setup',
          value: '**Configure bot features**\nâ€¢ `/setup welcome` - Set welcome messages\nâ€¢ `/setup autorole` - Add auto-roles\nâ€¢ `/setup toxicity` - Configure toxicity detection',
        },
        {
          name: 'ðŸ›¡ï¸ /moderation',
          value: '**AI-powered moderation (Mistral AI)**\nâ€¢ `/moderation setchannel` - Configure per-channel settings\nâ€¢ `/moderation viewchannel` - View channel settings\nâ€¢ `/moderation toggle` - Enable/disable moderation\nâ€¢ `/moderation list` - List all configured channels',
        },
        {
          name: 'ðŸ“ /appeal',
          value: 'Appeal a moderation action if you believe it was incorrect.',
        },
        {
          name: 'ðŸ‘® /reviewappeal',
          value: '**Moderators only** - Review and process user appeals.',
        },
        {
          name: 'ðŸ“Š /stats',
          value: 'View detailed server statistics including active users and dead channels.',
        },
        {
          name: 'ðŸŒ Dashboard',
          value: 'Visit the web dashboard for advanced management and analytics.',
        },
        {
          name: 'âœ¨ Features',
          value: 'â€¢ Welcome messages with auto-roles\nâ€¢ AI rewrite suggestions (Mistral AI)\nâ€¢ Per-channel moderation styles\nâ€¢ Appeals system for users\nâ€¢ Active user tracking\nâ€¢ Dead channel detection\nâ€¢ Modern web dashboard',
        },
      ],
      footer: {
        text: 'Saya | Powered by Mistral AI',
      },
      timestamp: new Date(),
    }],
    ephemeral: true,
  });
}

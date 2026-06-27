import { SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('Get help with Saya commands');

export async function execute(interaction) {
  await interaction.reply({
    embeds: [{
      title: '🌸 Saya Help',
      description: 'Your all-in-one AI moderation bot.\nType `/` in any channel to see all available commands.',
      color: 0x5865f2,
      fields: [
        {
          name: '🛡️ Moderation',
          value: '`/moderation` — AI-powered per-channel moderation (Mistral AI)\n`/reviewappeal` — Review and process user appeals',
          inline: false,
        },
        {
          name: '👥 Management',
          value: '`/role` — Add or remove roles from users\n`/setup` — Configure welcome, auto-roles, toxicity',
          inline: false,
        },
        {
          name: '📊 Engagement',
          value: '`/poll` — Create interactive polls with live voting\n`/announce` — Send or schedule announcements\n`/leaderboard` — View XP rankings and your rank\n`/rank` — Check your XP rank card',
          inline: false,
        },
        {
          name: '🤝 Social',
          value: '`/bridge` — Cross-server bridge events',
          inline: false,
        },
        {
          name: '🎫 Support',
          value: '`/ticket` — Open support tickets',
          inline: false,
        },
        {
          name: '💾 System',
          value: '`/backup` — Backup & restore server config\n`/stats` — View server analytics',
          inline: false,
        },
        {
          name: 'ℹ️ General',
          value: '`/help` — Show this message\n`/appeal` — Appeal a moderation action',
          inline: false,
        },
      ],
      footer: {
        text: 'Saya | Powered by Mistral AI | 14 commands',
      },
      timestamp: new Date(),
    }],
    ephemeral: true,
  });
}

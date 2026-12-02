import { EmbedBuilder } from 'discord.js';
import { Birthday } from '../models/Birthday.js';
import { GuildSettings } from '../models/GuildSettings.js';

const BIRTHDAY_GIFS = [
  'https://media.giphy.com/media/g5R9dok94mrIvplmZd/giphy.gif',
  'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif',
  'https://media.giphy.com/media/feio2yIUMtdqWjRiaF/giphy.gif',
];

function getZonedParts(date, timeZone = 'UTC') {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
    return {
      year: Number(parts.year),
      month: Number(parts.month), // 1-12
      day: Number(parts.day),     // 1-31
      hhmm: `${parts.hour === '24' ? '00' : parts.hour}:${parts.minute}`,
    };
  } catch {
    // Fallback to UTC if an invalid timezone string was stored
    const iso = date.toISOString();
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hhmm: iso.slice(11, 16),
    };
  }
}

export const BirthdayService = {
  async checkBirthdays(client) {
    if (!client) return;

    try {
      // Lean projection: only fetch guilds that actually have birthdays enabled + a channel configured
      const guildConfigs = await GuildSettings.find({
        'moderation.birthdays.enabled': true,
        'moderation.birthdays.channelId': { $exists: true, $ne: '' },
      })
        .select('guildId moderation.birthdays')
        .lean();

      if (guildConfigs.length === 0) return;

      const now = new Date();

      for (const cfg of guildConfigs) {
        const bdayCfg = cfg.moderation?.birthdays;
        if (!bdayCfg?.enabled || !bdayCfg?.channelId) continue;

        const tz = bdayCfg.timezone || 'UTC';
        const targetTime = bdayCfg.time || '09:00';
        const zoned = getZonedParts(now, tz);

        // Wait until the configured local time in the server's timezone has arrived
        if (zoned.hhmm < targetTime) continue;

        const guild = client.guilds.cache.get(cfg.guildId);
        if (!guild) continue;

        const channel = guild.channels.cache.get(bdayCfg.channelId);
        if (!channel || !channel.isTextBased()) continue;

        // Fetch only uncelebrated birthdays for this guild & year (.lean() = minimal RAM)
        const candidates = await Birthday.find({
          guildId: cfg.guildId,
          lastCelebratedYear: { $ne: zoned.year },
        }).lean();

        for (const b of candidates) {
          const d = new Date(b.date);
          if (Number.isNaN(d.getTime())) continue;

          const bMonth = d.getUTCMonth() + 1;
          const bDay = d.getUTCDate();
          if (bMonth !== zoned.month || bDay !== zoned.day) continue;

          // Atomically claim celebration for this year so restarts/overlaps never double-send
          const claimed = await Birthday.findOneAndUpdate(
            { _id: b._id, lastCelebratedYear: { $ne: zoned.year } },
            { $set: { lastCelebratedYear: zoned.year, updatedAt: new Date() } },
            { new: false }
          ).lean();

          if (!claimed) continue;

          const birthYear = d.getUTCFullYear();
          const computedAge = birthYear > 1900 && birthYear < zoned.year ? zoned.year - birthYear : (b.age || '');
          const template = bdayCfg.message || 'Happy Birthday {user}! 🎂 Hope you have an amazing day!';
          const text = template
            .replace(/\{user\}/g, `<@${b.userId}>`)
            .replace(/\{age\}/g, computedAge ? String(computedAge) : '');

          const embed = new EmbedBuilder()
            .setTitle('🎂 Happy Birthday!')
            .setDescription(text)
            .setColor(0xec4899)
            .setTimestamp(new Date());

          if (b.avatar) {
            embed.setThumbnail(b.avatar);
          }

          if (bdayCfg.includeGif !== false) {
            const gifUrl = BIRTHDAY_GIFS[(zoned.day + b.userId.length) % BIRTHDAY_GIFS.length];
            embed.setImage(gifUrl);
          }

          const mentionPrefix =
            bdayCfg.mentionRole && bdayCfg.roleId ? `<@&${bdayCfg.roleId}> <@${b.userId}>` : `<@${b.userId}>`;

          await channel.send({ content: mentionPrefix, embeds: [embed] }).catch((err) => {
            console.error(`Failed to send birthday message in guild ${cfg.guildId}:`, err.message);
          });

          // Optionally assign the configured birthday role
          if (bdayCfg.roleId) {
            const member = await guild.members.fetch(b.userId).catch(() => null);
            const role = guild.roles.cache.get(bdayCfg.roleId);
            if (member && role && !member.roles.cache.has(role.id)) {
              await member.roles.add(role).catch(() => {});
            }
          }
        }
      }
    } catch (error) {
      console.error('Error checking birthdays:', error);
    }
  },
};

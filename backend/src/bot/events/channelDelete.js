import { Events } from 'discord.js';
import { Ticket } from '../../models/Ticket.js';

export const name = Events.ChannelDelete;

export async function execute(channel) {
  if (!channel?.id || !channel?.guildId) return;

  try {
    await Ticket.updateMany(
      { channelId: channel.id, status: 'Open' },
      { $set: { status: 'Closed', closedAt: new Date() } }
    );
  } catch (error) {
    console.error('[ChannelDelete] Failed to close deleted ticket record:', error);
  }
}

import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema({
  guildId: { type: String, required: true },
  panelId: { type: String, ref: 'TicketPanel' },
  channelId: { type: String, required: true },
  openerId: { type: String, required: true },
  status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
  createdAt: { type: Date, default: Date.now },
  closedAt: { type: Date }
});

ticketSchema.index({ guildId: 1, status: 1, createdAt: -1 });
ticketSchema.index({ guildId: 1, openerId: 1, status: 1 });
ticketSchema.index({ channelId: 1, status: 1 });

export const Ticket = mongoose.model('Ticket', ticketSchema);

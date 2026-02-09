import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema({
  guildId: { type: String, required: true },
  panelId: { type: String, ref: 'TicketPanel' },
  channelId: { type: String, required: true },
  openerId: { type: String, required: true },
  status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
  createdAt: { type: Date, default: Date.now },
  closedAt: { type: Date },
  transcript: [{
    authorId: String,
    authorTag: String,
    content: String,
    timestamp: Date,
    embeds: Array,
    attachments: Array
  }]
});

export const Ticket = mongoose.model('Ticket', ticketSchema);

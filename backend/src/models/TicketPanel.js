import mongoose from 'mongoose';

const ticketPanelSchema = new mongoose.Schema({
  guildId: { type: String, required: true },
  name: { type: String, required: true }, // e.g., "General Support"
  
  // Panel Location
  channelId: { type: String, required: true },
  messageId: { type: String }, // To update/delete the panel message
  
  // Embed Customization
  embedTitle: { type: String, default: 'Open a Ticket' },
  embedDescription: { type: String, default: 'Click the button below to open a support ticket.' },
  embedColor: { type: String, default: '#5865F2' },
  
  // Button Customization
  buttonText: { type: String, default: 'Open Ticket' },
  buttonEmoji: { type: String, default: '🎫' },
  buttonStyle: { type: String, default: 'Primary' }, // Primary, Secondary, Success, Danger
  
  // Ticket Settings
  supportRoleId: { type: String }, // Who can see the ticket
  ticketCategory: { type: String }, // Category to create tickets in
  namingScheme: { type: String, default: 'ticket-{username}' }, // ticket-{username}, ticket-{id}
  welcomeMessage: { type: String, default: 'Hello {user}, a staff member will be with you shortly.' },
  
  createdAt: { type: Date, default: Date.now }
});

ticketPanelSchema.index({ guildId: 1, createdAt: -1 });

export const TicketPanel = mongoose.model('TicketPanel', ticketPanelSchema);

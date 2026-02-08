import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    index: true,
  },
  channelId: {
    type: String,
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  scheduledFor: {
    type: Date,
    index: true,
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'sent', 'failed'],
    default: 'draft',
  },
  stats: {
    views: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    reactions: { type: Number, default: 0 },
  },
  authorId: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
  sentAt: Date,
});

export const Announcement = mongoose.model('Announcement', announcementSchema);

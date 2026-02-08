import mongoose from 'mongoose';

const scheduledAnnouncementSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    index: true,
  },
  channelIds: [{
    type: String,
    required: true,
  }],
  content: {
    type: String,
    required: true,
  },
  scheduledFor: {
    type: Date,
    required: true,
    index: true,
  },
  repeatInterval: {
    type: String,
    enum: ['none', 'daily', 'weekly', 'monthly'],
    default: 'none',
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'failed', 'cancelled'],
    default: 'pending',
    index: true,
  },
  crossPost: {
    type: Boolean,
    default: false,
  },
  engagementStats: {
    views: { type: Number, default: 0 },
    reactions: { type: Number, default: 0 },
    replies: { type: Number, default: 0 },
  },
  createdBy: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const ScheduledAnnouncement = mongoose.model('ScheduledAnnouncement', scheduledAnnouncementSchema);

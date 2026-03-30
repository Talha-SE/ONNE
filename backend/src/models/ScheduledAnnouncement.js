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
  type: {
    type: String,
    enum: ['announcement', 'reminder'],
    default: 'announcement',
    index: true,
  },
  timezone: {
    type: String,
    default: 'UTC',
  },
  mentions: [{
    type: String, // Role IDs or User IDs
  }],
  embed: {
    title: String,
    description: String,
    color: String,
    image: String,
    footer: String,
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
    clicks: { type: Number, default: 0 },
    reactions: { type: Number, default: 0 },
    replies: { type: Number, default: 0 },
  },
  sentMessages: [{
    channelId: { type: String, required: true },
    messageId: { type: String, required: true },
    reactions: { type: Number, default: 0 },
    sentAt: { type: Date, default: Date.now },
  }],
  createdBy: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const ScheduledAnnouncement = mongoose.model('ScheduledAnnouncement', scheduledAnnouncementSchema);

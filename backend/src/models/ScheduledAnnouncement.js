import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  action: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  details: { type: mongoose.Schema.Types.Mixed },
  status: { type: String },
  error: { type: String },
}, { _id: false });

const sentMessageSchema = new mongoose.Schema({
  channelId: { type: String, required: true },
  messageId: { type: String, required: true },
  reactions: { type: Number, default: 0 },
  sentAt: { type: Date, default: Date.now },
  engagement: {
    views: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    reactions: { type: Number, default: 0 },
    replies: { type: Number, default: 0 },
  }
}, { _id: false });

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
    enum: ['none', 'daily', 'weekly', 'monthly', 'custom'],
    default: 'none',
  },
  cronExpression: {
    type: String,
    default: null,
  },
  timezone: {
    type: String,
    default: 'UTC',
  },
  type: {
    type: String,
    enum: ['announcement', 'reminder'],
    default: 'announcement',
    index: true,
  },
  mentions: [{
    type: String,
  }],
  embed: {
    title: String,
    description: String,
    color: String,
    image: String,
    thumbnail: String,
    footer: String,
    author: {
      name: String,
      iconURL: String,
      url: String,
    },
    fields: [{
      name: String,
      value: String,
      inline: Boolean,
    }],
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'failed', 'cancelled', 'paused'],
    default: 'pending',
    index: true,
  },
  crossPost: {
    type: Boolean,
    default: false,
  },
  templateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AnnouncementTemplate',
    default: null,
  },
  variables: {
    type: Map,
    of: String,
    default: {},
  },
  retryConfig: {
    maxRetries: { type: Number, default: 3 },
    retryCount: { type: Number, default: 0 },
    retryDelayMs: { type: Number, default: 60000 },
    lastRetryAt: { type: Date },
  },
  recurrence: {
    endAfter: { type: Number, default: null },
    endBy: { type: Date, default: null },
    occurrences: { type: Number, default: 0 },
    skipNext: { type: Boolean, default: false },
  },
  sentMessages: [sentMessageSchema],
  auditLog: [auditLogSchema],
  engagementStats: {
    views: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    reactions: { type: Number, default: 0 },
    replies: { type: Number, default: 0 },
    uniqueViewers: { type: Number, default: 0 },
  },
  createdBy: String,
  updatedBy: String,
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

scheduledAnnouncementSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

scheduledAnnouncementSchema.index({ guildId: 1, status: 1, scheduledFor: 1 });
scheduledAnnouncementSchema.index({ guildId: 1, createdAt: -1 });

export const ScheduledAnnouncement = mongoose.model('ScheduledAnnouncement', scheduledAnnouncementSchema);

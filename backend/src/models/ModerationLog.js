import mongoose from 'mongoose';

const moderationLogSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    index: true,
  },
  userId: {
    type: String,
    required: true,
    index: true,
  },
  channelId: {
    type: String,
    required: true,
  },
  messageId: {
    type: String,
  },
  content: {
    type: String,
    required: true,
  },
  action: {
    type: String,
    enum: ['delete', 'delete_message', 'deleted', 'warn', 'warned', 'flagged', 'timeout', 'ban', 'raid_defense', 'appealed', 'appeal_approved', 'appeal_rejected'],
    required: true,
  },
  reason: {
    type: String,
  },
  analysis: {
    score: Number,
    categories: [String],
    severity: String,
    explanation: String,
    aiPowered: Boolean,
  },
  moderationContext: {
    channelType: String,
    moderationStyle: String,
  },
  moderatorId: {
    type: String, // if action was taken by a moderator
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

// Compound indexes for analytics
moderationLogSchema.index({ guildId: 1, timestamp: -1 });
moderationLogSchema.index({ guildId: 1, userId: 1, timestamp: -1 });
moderationLogSchema.index({ guildId: 1, action: 1, timestamp: -1 });

// Auto-delete logs older than 90 days
moderationLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const ModerationLog = mongoose.model('ModerationLog', moderationLogSchema);

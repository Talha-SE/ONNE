import mongoose from 'mongoose';

const moderationAppealSchema = new mongoose.Schema({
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
    required: true,
  },
  originalContent: {
    type: String,
    required: true,
  },
  flagReason: {
    type: String,
    required: true,
  },
  flagScore: {
    type: Number,
    required: true,
  },
  flagCategories: [{
    type: String,
  }],
  appealReason: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'under_review'],
    default: 'pending',
    index: true,
  },
  reviewedBy: {
    type: String, // moderator user ID
  },
  reviewNotes: {
    type: String,
  },
  reviewedAt: {
    type: Date,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Compound indexes
moderationAppealSchema.index({ guildId: 1, status: 1, createdAt: -1 });
moderationAppealSchema.index({ guildId: 1, userId: 1, createdAt: -1 });

export const ModerationAppeal = mongoose.model('ModerationAppeal', moderationAppealSchema);

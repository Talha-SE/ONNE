import mongoose from 'mongoose';

const channelModerationSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    index: true,
  },
  channelId: {
    type: String,
    required: true,
    index: true,
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  moderationStyle: {
    type: String,
    enum: ['lenient', 'balanced', 'strict'],
    default: 'balanced',
  },
  channelType: {
    type: String,
    enum: ['general', 'casual', 'professional', 'gaming', 'support', 'nsfw'],
    default: 'general',
  },
  customThreshold: {
    type: Number,
    min: 0,
    max: 1,
    default: null, // null means use guild default
  },
  autoActions: {
    deleteMessage: {
      type: Boolean,
      default: true,
    },
    sendRewriteSuggestion: {
      type: Boolean,
      default: true,
    },
    notifyModerators: {
      type: Boolean,
      default: true,
    },
    warnUser: {
      type: Boolean,
      default: true,
    },
  },
  exceptions: {
    allowedUsers: [{
      type: String, // user IDs
    }],
    allowedRoles: [{
      type: String, // role IDs
    }],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound index for quick lookups
channelModerationSchema.index({ guildId: 1, channelId: 1 }, { unique: true });

channelModerationSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export const ChannelModeration = mongoose.model('ChannelModeration', channelModerationSchema);

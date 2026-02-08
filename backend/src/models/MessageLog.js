import mongoose from 'mongoose';

const messageLogSchema = new mongoose.Schema({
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
  userId: {
    type: String,
    required: true,
    index: true,
  },
  content: String,
  timestamp: {
    type: Date,
    default: Date.now,
  },
}, {
  timeseries: {
    timeField: 'timestamp',
    metaField: 'guildId',
    granularity: 'hours',
  },
});

// Create compound index for efficient queries
messageLogSchema.index({ guildId: 1, timestamp: -1 });
messageLogSchema.index({ guildId: 1, channelId: 1, timestamp: -1 });
messageLogSchema.index({ guildId: 1, userId: 1, timestamp: -1 });

// Auto-delete messages older than 90 days
messageLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const MessageLog = mongoose.model('MessageLog', messageLogSchema);

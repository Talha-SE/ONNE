import mongoose from 'mongoose';

const autoTaskSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  channelId: {
    type: String,
    required: true,
  },
  messageContent: {
    type: String,
    required: true,
    maxlength: 2000,
  },
  cronExpression: {
    type: String,
    required: true,
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  lastRunAt: {
    type: Date,
    default: null,
  },
  lastRunStatus: {
    type: String,
    enum: ['success', 'failed', null],
    default: null,
  },
  lastError: {
    type: String,
    default: null,
  },
  runCount: {
    type: Number,
    default: 0,
  },
  createdBy: {
    type: String,
    default: null,
  },
  timezone: {
    type: String,
    default: 'UTC',
  },
}, {
  timestamps: true,
});

autoTaskSchema.index({ guildId: 1, enabled: 1 });

export const AutoTask = mongoose.model('AutoTask', autoTaskSchema);
export default AutoTask;

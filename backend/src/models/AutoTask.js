import mongoose from 'mongoose';

const aiConfigSchema = new mongoose.Schema({
  systemPrompt: { type: String, default: '', maxlength: 2000 },
  topic: { type: String, default: '', maxlength: 500 },
  contextDetails: { type: String, default: '', maxlength: 2000 },
  tone: { type: String, enum: ['casual', 'professional', 'fun', 'educational', 'engaging'], default: 'casual' },
  targetRoleId: { type: String, default: '' },
  maxResponseLength: { type: Number, default: 300, min: 50, max: 1000 },
  replyEnabled: { type: Boolean, default: true },
}, { _id: false });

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
    default: '',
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
  taskType: {
    type: String,
    enum: ['standard', 'ai_post', 'ai_discussion'],
    default: 'standard',
  },
  aiConfig: {
    type: aiConfigSchema,
    default: () => ({}),
  },
  replyCount: {
    type: Number,
    default: 0,
  },
  lastReplyAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

autoTaskSchema.index({ guildId: 1, enabled: 1 });

export const AutoTask = mongoose.model('AutoTask', autoTaskSchema);
export default AutoTask;

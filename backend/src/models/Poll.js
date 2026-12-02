import mongoose from 'mongoose';

const pollSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    index: true,
  },
  channelId: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['poll', 'decision'],
    default: 'poll'
  },
  question: {
    type: String,
    required: true,
  },
  description: String, // Context for decisions
  options: [{
    text: { type: String, required: true },
    votes: { type: Number, default: 0 },
    voters: [String] // Array of user IDs who voted for this option
  }],
  // Global voters list to track who voted in general (for single vote enforcement)
  voters: [{
    userId: String,
    optionIndex: Number,
    weight: { type: Number, default: 1 }, // Track vote weight
    timestamp: { type: Date, default: Date.now }
  }],
  settings: {
    allowMultiple: { type: Boolean, default: false },
    anonymous: { type: Boolean, default: false },
    weighted: { type: Boolean, default: false },
    roleWeights: [{
      roleId: String,
      weight: Number
    }],
    verifiedOnly: { type: Boolean, default: false },
    recurrence: {
      enabled: { type: Boolean, default: false },
      frequency: { type: String, enum: ['daily', 'weekly', 'monthly'] },
      nextRun: Date
    },
    automation: {
      enabled: { type: Boolean, default: false },
      action: { type: String, enum: ['role', 'announcement', 'event', 'none'] },
      targetId: String, // roleId or channelId
      triggerOptionIndex: Number // Which option triggers this
    }
  },
  status: {
    type: String,
    enum: ['active', 'closed', 'scheduled'],
    default: 'active',
  },
  endsAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  authorId: String,
  messageId: String,
});

pollSchema.virtual('totalVotes').get(function() {
  return this.options.reduce((acc, opt) => acc + opt.votes, 0);
});

pollSchema.set('toJSON', { virtuals: true });
pollSchema.set('toObject', { virtuals: true });

pollSchema.index({ guildId: 1, status: 1, endsAt: 1 });
pollSchema.index({ messageId: 1 });
pollSchema.index({ 'settings.recurrence.enabled': 1, 'settings.recurrence.nextRun': 1 });

export const Poll = mongoose.model('Poll', pollSchema);

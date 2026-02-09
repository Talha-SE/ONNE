import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['feedback', 'feature_request', 'bug_report'],
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxLength: 100,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxLength: 2000,
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
  },
  category: {
    type: String,
    enum: ['general', 'dashboard', 'moderation', 'analytics', 'automation', 'other'],
    default: 'general',
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'rejected'],
    default: 'pending',
  },
  userId: {
    type: String,
    required: true,
    index: true,
  },
  userTag: {
    type: String,
    required: true,
  },
  guildId: {
    type: String,
    index: true,
  },
  attachment: {
    type: String, // Base64 string
    required: false,
  },
  adminResponse: {
    type: String,
    trim: true,
    maxLength: 1000,
  },
  adminResponderId: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  }
});

feedbackSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

export const Feedback = mongoose.model('Feedback', feedbackSchema);

import mongoose from 'mongoose';

const userActivitySchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  messageCount: { type: Number, default: 0 },
  lastMessageAt: Date,
  xp: { type: Number, default: 0 },
  level: { type: Number, default: 0 },
});

// Compound index for quick lookup
userActivitySchema.index({ guildId: 1, userId: 1 }, { unique: true });

export const UserActivity = mongoose.model('UserActivity', userActivitySchema);

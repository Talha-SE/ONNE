import mongoose from 'mongoose';

const birthdaySchema = new mongoose.Schema({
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
  username: String,
  avatar: String,
  date: {
    type: Date,
    required: true,
  },
  age: Number,
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Ensure one birthday per user per guild
birthdaySchema.index({ guildId: 1, userId: 1 }, { unique: true });

export const Birthday = mongoose.model('Birthday', birthdaySchema);

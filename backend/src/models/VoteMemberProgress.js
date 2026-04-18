import mongoose from 'mongoose';

const voteMemberProgressSchema = new mongoose.Schema(
  {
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
    totalVotes: {
      type: Number,
      default: 0,
    },
    totalPoints: {
      type: Number,
      default: 0,
    },
    lastVoteAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

voteMemberProgressSchema.index({ guildId: 1, userId: 1 }, { unique: true });
voteMemberProgressSchema.index({ guildId: 1, totalPoints: -1 });

export const VoteMemberProgress = mongoose.model('VoteMemberProgress', voteMemberProgressSchema);

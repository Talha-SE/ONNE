import mongoose from 'mongoose';

const topggVoteSchema = new mongoose.Schema(
  {
    voteKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    voteId: {
      type: String,
      default: null,
      index: true,
    },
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
    voteType: {
      type: String,
      default: 'upvote',
    },
    query: {
      type: String,
      default: null,
    },
    weight: {
      type: Number,
      default: 1,
    },
    pointsAwarded: {
      type: Number,
      default: 0,
    },
    votedAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    source: {
      type: String,
      default: 'topgg_webhook',
    },
  },
  { timestamps: true }
);

topggVoteSchema.index({ guildId: 1, votedAt: -1 });
topggVoteSchema.index({ guildId: 1, userId: 1 });

export const TopggVote = mongoose.model('TopggVote', topggVoteSchema);

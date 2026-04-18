import mongoose from 'mongoose';

const campaignDeliverableSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
      index: true,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SponsorCampaign',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['announcement', 'event', 'pinned_post', 'recap', 'video', 'custom'],
      default: 'custom',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxLength: 120,
    },
    description: {
      type: String,
      default: '',
      maxLength: 1600,
    },
    dueAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'approved', 'missed'],
      default: 'pending',
      index: true,
    },
    proofMessageUrl: {
      type: String,
      default: '',
      maxLength: 600,
    },
    proofScreenshotUrl: {
      type: String,
      default: '',
      maxLength: 600,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    reviewerUserId: {
      type: String,
      default: null,
    },
    onTime: {
      type: Boolean,
      default: null,
    },
  },
  { timestamps: true }
);

campaignDeliverableSchema.index({ guildId: 1, campaignId: 1, dueAt: 1 });
campaignDeliverableSchema.index({ guildId: 1, status: 1, dueAt: 1 });

const CampaignDeliverable = mongoose.model('CampaignDeliverable', campaignDeliverableSchema);
export default CampaignDeliverable;
export { CampaignDeliverable };

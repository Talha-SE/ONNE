import mongoose from 'mongoose';

const sponsorCampaignSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
      index: true,
    },
    sponsorLeadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SponsorLead',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxLength: 140,
    },
    status: {
      type: String,
      enum: ['planning', 'active', 'delivered', 'cancelled'],
      default: 'planning',
      index: true,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    budget: {
      type: Number,
      default: 0,
      min: 0,
    },
    goals: {
      type: String,
      default: '',
      maxLength: 2000,
    },
    notes: {
      type: String,
      default: '',
      maxLength: 3000,
    },
    qualityScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    renewalProbability: {
      type: Number,
      default: 50,
      min: 0,
      max: 100,
    },
    deliverablesSummary: {
      total: { type: Number, default: 0, min: 0 },
      completed: { type: Number, default: 0, min: 0 },
      onTime: { type: Number, default: 0, min: 0 },
      overdue: { type: Number, default: 0, min: 0 },
    },
    metrics: {
      linkClicks: { type: Number, default: 0, min: 0 },
      manualConversions: { type: Number, default: 0, min: 0 },
      estimatedRevenue: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true }
);

sponsorCampaignSchema.index({ guildId: 1, status: 1, startDate: -1 });
sponsorCampaignSchema.index({ guildId: 1, updatedAt: -1 });

const SponsorCampaign = mongoose.model('SponsorCampaign', sponsorCampaignSchema);
export default SponsorCampaign;
export { SponsorCampaign };

import mongoose from 'mongoose';

const businessLinkSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      index: true,
      minlength: 5,
      maxlength: 24,
    },
    destinationUrl: {
      type: String,
      required: true,
      maxLength: 600,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SponsorCampaign',
      default: null,
      index: true,
    },
    channelId: {
      type: String,
      default: null,
      index: true,
    },
    ctaLabel: {
      type: String,
      default: '',
      maxLength: 120,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    clicksTotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    manualConversions: {
      type: Number,
      default: 0,
      min: 0,
    },
    estimatedRevenue: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastClickedAt: {
      type: Date,
      default: null,
    },
    createdByUserId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

businessLinkSchema.index({ guildId: 1, createdAt: -1 });
businessLinkSchema.index({ guildId: 1, campaignId: 1 });

const BusinessLink = mongoose.model('BusinessLink', businessLinkSchema);
export default BusinessLink;
export { BusinessLink };

import mongoose from 'mongoose';

const businessLinkEventSchema = new mongoose.Schema(
  {
    linkId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BusinessLink',
      required: true,
      index: true,
    },
    guildId: {
      type: String,
      required: true,
      index: true,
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
    },
    clickedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    refTag: {
      type: String,
      default: '',
      maxLength: 120,
    },
    query: {
      type: String,
      default: '',
      maxLength: 800,
    },
    userAgentHash: {
      type: String,
      default: null,
      maxLength: 80,
    },
    ipHash: {
      type: String,
      default: null,
      maxLength: 80,
    },
  },
  { timestamps: false }
);

businessLinkEventSchema.index({ guildId: 1, clickedAt: -1 });
businessLinkEventSchema.index({ linkId: 1, clickedAt: -1 });

const BusinessLinkEvent = mongoose.model('BusinessLinkEvent', businessLinkEventSchema);
export default BusinessLinkEvent;
export { BusinessLinkEvent };

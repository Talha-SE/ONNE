import mongoose from 'mongoose';

const sponsorLeadSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
      index: true,
    },
    brandName: {
      type: String,
      required: true,
      trim: true,
      maxLength: 120,
    },
    contactName: {
      type: String,
      default: '',
      trim: true,
      maxLength: 120,
    },
    contactEmail: {
      type: String,
      default: '',
      trim: true,
      maxLength: 160,
    },
    contactHandle: {
      type: String,
      default: '',
      trim: true,
      maxLength: 120,
    },
    source: {
      type: String,
      enum: ['inbound', 'outbound', 'referral', 'discord', 'other'],
      default: 'other',
    },
    stage: {
      type: String,
      enum: ['new', 'contacted', 'negotiating', 'active', 'delivered', 'renewal', 'lost'],
      default: 'new',
      index: true,
    },
    dealValueEstimate: {
      type: Number,
      default: 0,
      min: 0,
    },
    nextActionAt: {
      type: Date,
      default: null,
    },
    ownerUserId: {
      type: String,
      default: null,
      index: true,
    },
    notes: {
      type: String,
      default: '',
      maxLength: 3000,
    },
    lastStageChangeAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

sponsorLeadSchema.index({ guildId: 1, stage: 1, updatedAt: -1 });
sponsorLeadSchema.index({ guildId: 1, nextActionAt: 1 });

const SponsorLead = mongoose.model('SponsorLead', sponsorLeadSchema);
export default SponsorLead;
export { SponsorLead };

import mongoose from 'mongoose';

const payoutLedgerEntrySchema = new mongoose.Schema(
  {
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
    partnerId: {
      type: String,
      default: null,
      index: true,
    },
    recipientLabel: {
      type: String,
      required: true,
      trim: true,
      maxLength: 120,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      trim: true,
      maxLength: 8,
    },
    payoutMethod: {
      type: String,
      enum: ['manual_bank', 'paypal', 'crypto', 'other'],
      default: 'other',
    },
    status: {
      type: String,
      enum: ['draft', 'approved', 'paid', 'cancelled'],
      default: 'draft',
      index: true,
    },
    periodMonth: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}$/,
      index: true,
    },
    notes: {
      type: String,
      default: '',
      maxLength: 2000,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    createdByUserId: {
      type: String,
      default: null,
    },
    approvedByUserId: {
      type: String,
      default: null,
    },
    paidByUserId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

payoutLedgerEntrySchema.index({ guildId: 1, periodMonth: 1, status: 1 });
payoutLedgerEntrySchema.index({ guildId: 1, createdAt: -1 });

const PayoutLedgerEntry = mongoose.model('PayoutLedgerEntry', payoutLedgerEntrySchema);
export default PayoutLedgerEntry;
export { PayoutLedgerEntry };

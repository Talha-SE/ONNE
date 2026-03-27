import mongoose from 'mongoose';

const selectedServerSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true },
    name: { type: String, required: true },
    icon: { type: String, default: null },
  },
  { _id: false }
);

const paymentIntentSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    planId: {
      type: String,
      enum: ['free', 'starter', 'growth', 'pro'],
      required: true,
      index: true,
    },
    planName: { type: String, required: true },
    amount: { type: Number, required: true, default: 0 },
    billingCycle: {
      type: String,
      enum: ['monthly', 'yearly'],
      default: 'monthly',
    },
    patreonUrl: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending_redirect', 'redirected', 'approved', 'rejected'],
      default: 'pending_redirect',
      index: true,
    },
    selectedServers: {
      type: [selectedServerSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one server is required',
      },
    },
    source: { type: String, default: 'pricing_page' },
    ipAddress: { type: String, default: null },
    userAgent: { type: String, default: null },
  },
  { timestamps: true }
);

paymentIntentSchema.index({ createdAt: -1 });

export const PaymentIntent = mongoose.model('PaymentIntent', paymentIntentSchema);

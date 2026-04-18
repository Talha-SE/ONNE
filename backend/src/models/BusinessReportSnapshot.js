import mongoose from 'mongoose';

const businessReportSnapshotSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
      index: true,
    },
    cadence: {
      type: String,
      enum: ['weekly', 'monthly'],
      default: 'weekly',
      index: true,
    },
    periodStart: {
      type: Date,
      required: true,
    },
    periodEnd: {
      type: Date,
      required: true,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    sentToUserId: {
      type: String,
      default: null,
    },
    metrics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    topLinks: [{
      code: String,
      ctaLabel: String,
      clicksTotal: Number,
      manualConversions: Number,
      estimatedRevenue: Number,
    }],
    recommendations: [{
      type: String,
      maxLength: 400,
    }],
  },
  { timestamps: true }
);

businessReportSnapshotSchema.index({ guildId: 1, generatedAt: -1 });
businessReportSnapshotSchema.index({ guildId: 1, periodStart: -1, periodEnd: -1 });

const BusinessReportSnapshot = mongoose.model('BusinessReportSnapshot', businessReportSnapshotSchema);
export default BusinessReportSnapshot;
export { BusinessReportSnapshot };

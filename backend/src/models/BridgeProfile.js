import mongoose from 'mongoose';
import { BRIDGE_AUDIENCE_SIZES, BRIDGE_CATEGORIES } from '../config/bridge.js';

const bridgeProfileSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  guildName: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: BRIDGE_CATEGORIES
  },
  timezone: {
    type: String,
    default: 'UTC'
  },
  audienceSize: {
    type: String,
    enum: BRIDGE_AUDIENCE_SIZES,
    default: 'Small (< 100)'
  },
  trustScore: {
    type: Number,
    default: 100,
    min: 0,
    max: 100
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String
  }],
  optInDate: {
    type: Date,
    default: Date.now
  },
  stats: {
    eventsHosted: { type: Number, default: 0 },
    eventsJoined: { type: Number, default: 0 },
    totalParticipants: { type: Number, default: 0 }
  },
  reputation: {
    overallScore: { type: Number, default: 100, min: 0, max: 100 },
    reliabilityScore: { type: Number, default: 100, min: 0, max: 100 },
    partnerQualityScore: { type: Number, default: 100, min: 0, max: 100 },
    safetyScore: { type: Number, default: 100, min: 0, max: 100 },
    completedEvents: { type: Number, default: 0 },
    cancelledEvents: { type: Number, default: 0 },
    reportsReceived: { type: Number, default: 0 },
    lastCalculatedAt: { type: Date, default: null }
  },
  partnerStats: [{
    guildId: { type: String, required: true },
    guildName: { type: String, default: '' },
    eventsTogether: { type: Number, default: 0 },
    successfulEvents: { type: Number, default: 0 },
    avgQualityScore: { type: Number, default: 50 },
    lastEventAt: { type: Date, default: Date.now },
  }],
  safetySettings: {
    minAccountAgeDays: { type: Number, default: 7 },
    requireVerifiedPhone: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

const BridgeProfile = mongoose.model('BridgeProfile', bridgeProfileSchema);
export default BridgeProfile;
export { BridgeProfile };

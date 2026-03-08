import mongoose from 'mongoose';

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
    enum: ['Gaming', 'Anime', 'Technology', 'Study', 'Crypto', 'Art', 'Music', 'General']
  },
  timezone: {
    type: String,
    default: 'UTC'
  },
  audienceSize: {
    type: String,
    enum: ['Small (< 100)', 'Medium (100-1000)', 'Large (1000-5000)', 'Massive (5000+)'],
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

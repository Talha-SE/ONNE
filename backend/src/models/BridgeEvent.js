import mongoose from 'mongoose';
import { BRIDGE_CATEGORIES, BRIDGE_EVENT_LIMITS } from '../config/bridge.js';

const bridgeEventSchema = new mongoose.Schema({
  hostGuildId: {
    type: String,
    required: true,
    index: true
  },
  hostGuildName: {
    type: String,
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxLength: 100
  },
  description: {
    type: String,
    required: true,
    maxLength: 2000
  },
  category: {
    type: String,
    required: true,
    enum: BRIDGE_CATEGORIES,
  },
  startTime: {
    type: Date,
    required: true
  },
  durationMinutes: {
    type: Number,
    required: true,
    min: BRIDGE_EVENT_LIMITS.minDurationMinutes,
    max: BRIDGE_EVENT_LIMITS.maxDurationMinutes
  },
  maxParticipants: {
    type: Number,
    required: true,
    min: BRIDGE_EVENT_LIMITS.minParticipants,
    max: BRIDGE_EVENT_LIMITS.maxParticipants
  },
  currentParticipants: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['scheduled', 'active', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  participatingGuilds: [{
    guildId: String,
    guildName: String,
    joinedAt: { type: Date, default: Date.now },
    bridgeChannelId: { type: String, default: null },
    webhookId: { type: String, default: null },
    webhookToken: { type: String, default: null }
  }],
  settings: {
    createBridgeChannel: { type: Boolean, default: true },
    channelType: { type: String, enum: ['text', 'voice', 'hybrid'], default: 'text' },
    isPublic: { type: Boolean, default: true } // Visible to network or invite-only
  },
  bridgeChannelId: {
    type: String,
    default: null
  },
  stats: {
    messageCount: { type: Number, default: 0 },
    relaySuccessCount: { type: Number, default: 0 },
    relayFailureCount: { type: Number, default: 0 },
  },
  notificationSent: {
    type: Boolean,
    default: false
  },
  startedAt: {
    type: Date,
    default: null,
  },
  completedAt: {
    type: Date,
    default: null,
  },
  lastError: {
    type: String,
    default: null,
  },
}, {
  timestamps: true
});

const BridgeEvent = mongoose.model('BridgeEvent', bridgeEventSchema);
export default BridgeEvent;
export { BridgeEvent };

import mongoose from 'mongoose';

const roleRuleSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
  },
  roleId: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['time_in_server', 'activity_level', 'message_count', 'verification', 'workflow'],
    required: true,
  },
  requirements: {
    daysInServer: Number,
    messagesCount: Number,
    minLevel: Number, // For activity_level
    verificationLevel: String,
    // Workflow specific
    workflowType: { type: String, enum: ['reaction', 'button'] },
    channelId: String,
    messageId: String,
    emoji: String,
    buttonLabel: String,
    exclusive: { type: Boolean, default: false } // If true, removes other roles in this group/message
  },
  temporary: {
    type: Boolean,
    default: false,
  },
  durationDays: Number, // If temporary
  priority: {
    type: Number,
    default: 0,
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

roleRuleSchema.index({ guildId: 1, type: 1, 'requirements.workflowType': 1, 'requirements.messageId': 1 });

export const RoleRule = mongoose.model('RoleRule', roleRuleSchema);

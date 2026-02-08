import mongoose from 'mongoose';

const userRoleAssignmentSchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  roleId: { type: String, required: true },
  ruleId: { type: mongoose.Schema.Types.ObjectId, ref: 'RoleRule' }, 
  assignedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: true },
});

export const UserRoleAssignment = mongoose.model('UserRoleAssignment', userRoleAssignmentSchema);

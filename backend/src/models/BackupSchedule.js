import mongoose from 'mongoose';

const backupScheduleSchema = new mongoose.Schema({
  guildId: { type: String, required: true, unique: true, index: true },
  enabled: { type: Boolean, default: false },
  frequency: { type: String, enum: ['daily', 'weekly'], default: 'weekly' },
  nextRun: { type: Date },
  lastRun: { type: Date },
  
  // Triggers
  autoOnBotUpdate: { type: Boolean, default: false }, // "Auto-backup before bot updates"
  
  updatedAt: { type: Date, default: Date.now }
});

export const BackupSchedule = mongoose.model('BackupSchedule', backupScheduleSchema);

import mongoose from 'mongoose';

const backupSchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  name: { type: String, required: true }, // User-friendly name or Auto-generated
  type: { type: String, enum: ['manual', 'auto'], default: 'manual' },
  trigger: { 
    type: String, 
    enum: ['manual', 'scheduled', 'pre_update', 'pre_major_change'], 
    default: 'manual' 
  },
  createdAt: { type: Date, default: Date.now },
  createdBy: { type: String, required: true }, // User ID
  size: { type: Number }, // Size in bytes
  metadata: {
    roleCount: Number,
    channelCount: Number,
    changes: String // Summary of changes since last backup
  },
  data: { 
    type: Object, 
    required: true,
    select: false // Don't load heavy data by default in lists
  },
  // If we were using Supabase external storage, we might store a reference here
  storageType: { type: String, enum: ['local', 'supabase'], default: 'local' },
  externalReference: { type: String } // Path or ID in Supabase
});

export const Backup = mongoose.model('Backup', backupSchema);

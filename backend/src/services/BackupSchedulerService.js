import cron from 'node-cron';
import { BackupSchedule } from '../models/BackupSchedule.js';
import { BackupService } from './BackupService.js';
import { getClient } from '../bot/index.js';

export const BackupSchedulerService = {
  init() {
    console.log('Initializing Backup Scheduler...');
    
    // Check every hour if any backups need to run
    cron.schedule('0 * * * *', () => { 
      this.processScheduledBackups();
    });
    
    // Run immediately on startup to catch up missed ones
    // Delay slightly to ensure bot client is ready
    setTimeout(() => {
        this.processScheduledBackups();
    }, 10000);
  },

  async processScheduledBackups() {
    try {
      const now = new Date();
      const schedules = await BackupSchedule.find({
        enabled: true,
        nextRun: { $lte: now }
      });

      if (schedules.length > 0) {
        console.log(`[BackupScheduler] Found ${schedules.length} backups to run.`);
      }

      const client = getClient();
      if (!client || !client.isReady()) {
          console.log('[BackupScheduler] Client not ready, skipping cycle.');
          return;
      }

      for (const schedule of schedules) {
        try {
          const guild = client.guilds.cache.get(schedule.guildId);
          if (!guild) {
             console.warn(`[BackupScheduler] Guild ${schedule.guildId} not found/bot not in guild.`);
             continue;
          }

          const name = `Auto-Backup (${schedule.frequency}) - ${now.toLocaleDateString()}`;
          console.log(`[BackupScheduler] Running backup for ${guild.name}...`);
          
          await BackupService.createBackup(guild, 'system-scheduler', name);

          // Update next run
          const next = new Date();
          if (schedule.frequency === 'daily') {
            next.setDate(next.getDate() + 1);
          } else {
            next.setDate(next.getDate() + 7);
          }
          
          schedule.lastRun = now;
          schedule.nextRun = next;
          await schedule.save();
          console.log(`[BackupScheduler] Backup completed for ${guild.name}. Next run: ${next}`);

        } catch (err) {
          console.error(`[BackupScheduler] Failed to run backup for guild ${schedule.guildId}:`, err);
        }
      }
    } catch (error) {
      console.error('[BackupScheduler] Error in processScheduledBackups:', error);
    }
  },
  
  async updateSchedule(guildId, settings) {
      let schedule = await BackupSchedule.findOne({ guildId });
      if (!schedule) {
          schedule = new BackupSchedule({ guildId });
      }
      
      const wasEnabled = schedule.enabled;
      
      schedule.enabled = settings.enabled;
      schedule.frequency = settings.frequency;
      schedule.autoOnBotUpdate = settings.autoOnBotUpdate;
      
      // Calculate next run if enabling or if frequency changed while enabled
      if (settings.enabled) {
          if (!wasEnabled || !schedule.nextRun) {
             // If just enabled, set next run to tomorrow/next week relative to NOW?
             // Or maybe set it to "Next midnight"?
             // For simplicity, let's set it to NOW + Interval
             const next = new Date();
             if (schedule.frequency === 'daily') {
                next.setDate(next.getDate() + 1);
             } else {
                next.setDate(next.getDate() + 7);
             }
             schedule.nextRun = next;
          }
      }
      
      schedule.updatedAt = new Date();
      await schedule.save();
      return schedule;
  },

  async getSchedule(guildId) {
      return await BackupSchedule.findOne({ guildId }) || { enabled: false, frequency: 'weekly', autoOnBotUpdate: false };
  }
};

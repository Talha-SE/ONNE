import Queue from 'bull';
import { ScheduledAnnouncement } from '../models/ScheduledAnnouncement.js';

const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

let announcementQueue = null;
let queueErrorLogged = false;

function logQueueError(message, error) {
  if (queueErrorLogged) return;
  queueErrorLogged = true;
  console.error(message, error?.message || error);
}

export function initQueue() {
  if (!process.env.REDIS_URL) {
    console.log('ℹ️ REDIS_URL not set — AnnouncementQueue skipped (using node-cron SchedulerService)');
    announcementQueue = null;
    return;
  }

  try {
    announcementQueue = new Queue('announcements', REDIS_URL, {
      redis: {
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        retryStrategy(times) {
          return Math.min(times * 200, 3000);
        },
      },
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 60000,
        },
      },
    });

    announcementQueue.process('send', async (job) => {
      const { announcementId } = job.data;
      const announcement = await ScheduledAnnouncement.findById(announcementId);
      if (!announcement || announcement.status === 'cancelled' || announcement.status === 'paused') {
        return { success: false, reason: 'cancelled_or_paused' };
      }

      const { getClient } = await import('../bot/index.js');
      const client = getClient();
      if (!client) {
        throw new Error('Discord client not ready');
      }

      const { AnnouncementService } = await import('./AnnouncementService.js');
      const success = await AnnouncementService.sendAnnouncement(client, announcement);
      if (success) {
        await AnnouncementService.processRecurring(announcement);
      }
      return { success };
    });

    announcementQueue.on('failed', (job, err) => {
      console.error(`Announcement job ${job?.id} failed:`, err.message);
    });

    announcementQueue.on('completed', (job, result) => {
      if (result?.success) {
        console.log(`Announcement job ${job.id} completed successfully`);
      }
    });

    announcementQueue.on('error', (error) => {
      logQueueError('Announcement queue Redis error:', error);
    });

    console.log('Announcement queue initialized');
  } catch (error) {
    console.error('Failed to initialize announcement queue:', error.message);
    announcementQueue = null;
  }
}

export const AnnouncementQueue = {
  async schedule(announcement) {
    if (!announcementQueue) return null;

    try {
      const delay = Math.max(0, new Date(announcement.scheduledFor).getTime() - Date.now());
      return await announcementQueue.add('send', { announcementId: announcement._id }, { delay });
    } catch (error) {
      logQueueError('Failed to queue announcement job:', error);
      return null;
    }
  },

  async cancel(announcementId) {
    if (!announcementQueue) return;
    try {
      const jobs = await announcementQueue.getJobs(['delayed', 'waiting']);
      for (const job of jobs) {
        if (job.data.announcementId === announcementId) {
          await job.remove();
        }
      }
    } catch (error) {
      logQueueError('Failed to cancel announcement job:', error);
    }
  },

  async reschedule(announcement) {
    await this.cancel(announcement._id);
    return this.schedule(announcement);
  },

  async getQueueStatus() {
    if (!announcementQueue) return { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0 };
    try {
      const [waiting, active, completed, failed, delayed] = await Promise.all([
        announcementQueue.getWaitingCount(),
        announcementQueue.getActiveCount(),
        announcementQueue.getCompletedCount(),
        announcementQueue.getFailedCount(),
        announcementQueue.getDelayedCount(),
      ]);
      return { waiting, active, completed, failed, delayed };
    } catch (error) {
      logQueueError('Failed to read announcement queue status:', error);
      return { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0 };
    }
  },

  async close() {
    if (!announcementQueue) return;
    try {
      await announcementQueue.close();
    } catch (error) {
      logQueueError('Failed to close announcement queue:', error);
    }
  }
};

export default AnnouncementQueue;

import cron from 'node-cron';
import { RoleManager } from '../../services/roleManager.js';
import { config } from '../../config/config.js';
import { PollService } from '../../services/PollService.js';
import { ScheduledAnnouncement } from '../../models/ScheduledAnnouncement.js';
import { VoteRewardsService } from '../../services/VoteRewardsService.js';
import GrowthEngineService from '../../services/GrowthEngineService.js';
import BusinessReportService from '../../services/BusinessReportService.js';
import { AnnouncementQueue } from '../../services/AnnouncementQueue.js';
import { AnnouncementService } from '../../services/AnnouncementService.js';
import { BirthdayService } from '../../services/BirthdayService.js';

const runningJobs = new Set();

function getPositiveInt(value, fallback, minimum = 1) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isFinite(parsed) && parsed >= minimum) return parsed;
  return fallback;
}

async function runExclusive(key, handler) {
  if (runningJobs.has(key)) return;
  runningJobs.add(key);

  try {
    return await handler();
  } finally {
    runningJobs.delete(key);
  }
}

export const Scheduler = {
  cronTasks: new Map(),
  client: null,
  started: false,

  start(client) {
    if (this.started) return;

    this.started = true;
    this.client = client;
    console.log('⏰ Scheduler started with node-cron + Bull queue');

    this.initAnnouncementWorker();
    this.scheduleMinuteTasks();
    this.scheduleHourlyTasks();
    this.scheduleDailyTasks();
    this.scheduleCronAnnouncements();
    this.recoverMissedAnnouncements();

    setTimeout(() => {
      void runExclusive('hourly-initial', () => this.runHourlyTasks(client));
      void runExclusive('announcement-initial', () => this.checkScheduledAnnouncements(client));
      VoteRewardsService.processDueReminders(client).catch((error) => {
        console.error('Error processing initial vote reminders:', error);
      });
      void runExclusive('birthday-initial', () => BirthdayService.checkBirthdays(client));
    }, 10000);
  },

  initAnnouncementWorker() {
    // Worker is already initialized in AnnouncementQueue
  },

  async scheduleCronAnnouncements() {
    const announcements = await ScheduledAnnouncement.find({
      status: { $in: ['pending', 'paused'] },
      repeatInterval: 'custom',
      cronExpression: { $exists: true, $ne: null },
    });

    for (const ann of announcements) {
      if (ann.status === 'paused') continue;
      this.scheduleCronTask(ann);
    }
  },

  scheduleCronTask(announcement) {
    const { _id, cronExpression, timezone } = announcement;
    if (!cron.validate(cronExpression)) {
      console.error(`Invalid cron expression for announcement ${_id}`);
      return;
    }

    if (this.cronTasks.has(_id.toString())) {
      this.cronTasks.get(_id.toString()).stop();
    }

    const task = cron.schedule(cronExpression, async () => {
      const fresh = await ScheduledAnnouncement.findById(_id);
      if (!fresh || fresh.status !== 'pending') return;

      if (fresh.recurrence.skipNext) {
        fresh.recurrence.skipNext = false;
        await fresh.save();
        return;
      }

      const job = await AnnouncementQueue.schedule({
        ...fresh.toObject(),
        scheduledFor: new Date(),
      });

      if (fresh.recurrence.endAfter && fresh.recurrence.occurrences >= fresh.recurrence.endAfter) {
        fresh.status = 'sent';
        fresh.auditLog.push({ action: 'recurrence_ended', timestamp: new Date(), details: { reason: 'max_occurrences' }, status: 'sent' });
        await fresh.save();
        this.cronTasks.get(_id.toString())?.stop();
        this.cronTasks.delete(_id.toString());
      }
    }, { timezone: timezone || 'UTC', scheduled: true });

    this.cronTasks.set(_id.toString(), task);
  },

  async checkScheduledAnnouncements(client) {
    return runExclusive('scheduled-announcements', async () => {
      try {
        const now = new Date();
        const limit = getPositiveInt(process.env.SCHEDULED_ANNOUNCEMENTS_BATCH_LIMIT, 10, 1);
        const pending = await ScheduledAnnouncement.find({
          status: 'pending',
          repeatInterval: { $in: ['none', 'daily', 'weekly', 'monthly'] },
          scheduledFor: { $lte: now },
        })
          .sort({ scheduledFor: 1, _id: 1 })
          .limit(limit);

        if (pending.length > 0) {
          console.log(`Processing ${pending.length} scheduled announcements...`);
        }

        for (const ann of pending) {
          if (ann.retryConfig?.retryCount > 0) {
            ann.retryConfig.retryCount = 0;
          }

          const queuedJob = await AnnouncementQueue.schedule(ann);
          if (!queuedJob) {
            const sent = await AnnouncementService.sendAnnouncement(client, ann);
            if (sent) {
              await AnnouncementService.processRecurring(ann);
            }
          }
        }
      } catch (error) {
        console.error('Error in checkScheduledAnnouncements:', error);
      }
    });
  },

  scheduleMinuteTasks() {
    cron.schedule('* * * * *', () => {
      void runExclusive('minute-tasks', async () => {
        await this.checkScheduledAnnouncements(this.client);
        await PollService.checkEndedPolls(this.client);
        await PollService.checkRecurringPolls(this.client);
        await VoteRewardsService.processDueReminders(this.client).catch((error) => {
          console.error('Error processing vote reminders:', error);
        });
      });
    }, { timezone: 'UTC' });
  },

  scheduleHourlyTasks() {
    cron.schedule('0 * * * *', () => {
      void runExclusive('hourly-tasks', () => this.runHourlyTasks(this.client));
    }, { timezone: 'UTC' });

    // Check birthdays every 15 minutes so server-configured times & timezones trigger reliably
    cron.schedule('*/15 * * * *', () => {
      void runExclusive('birthday-tasks', () => BirthdayService.checkBirthdays(this.client));
    }, { timezone: 'UTC' });
  },

  scheduleDailyTasks() {
    cron.schedule('0 0 * * *', () => {
      void runExclusive('daily-tasks', () => this.runDailyTasks(this.client));
    }, { timezone: 'UTC' });
  },

  async runHourlyTasks(client) {
    console.log('⏰ Running hourly tasks...');
    await RoleManager.checkExpiredRoles(client);
    await GrowthEngineService.processDueWeeklyReports(client);
    await BusinessReportService.processDueReports(client);
  },

  async runDailyTasks(client) {
    console.log('⏰ Running daily tasks...');
    for (const guild of client.guilds.cache.values()) {
      try {
        // Avoid fetching full member lists for very large guilds to prevent huge memory spikes.
        // For large guilds, process only members currently cached and skip a full fetch.
        const threshold = config.discord.memberFetchThreshold || 1000;
        if (guild.memberCount > threshold) {
          console.log(`Skipping full member fetch for large guild ${guild.id} (${guild.memberCount} members). Processing cached members only.`);
          for (const member of guild.members.cache.values()) {
            if (member.user.bot) continue;
            await RoleManager.evaluateTimeInServerRules(guild, member);
          }
          continue;
        }

        const members = await guild.members.fetch();
        for (const member of members.values()) {
          if (member.user.bot) continue;
          await RoleManager.evaluateTimeInServerRules(guild, member);
        }
      } catch (err) {
        console.error(`Failed daily tasks for guild ${guild.name}:`, err);
      }
    }
  },

  async recoverMissedAnnouncements() {
    return runExclusive('recover-missed-announcements', async () => {
      try {
        const missed = await ScheduledAnnouncement.find({
          status: 'pending',
          scheduledFor: { $lte: new Date() },
        }).sort({ scheduledFor: 1, _id: 1 }).limit(getPositiveInt(process.env.SCHEDULED_ANNOUNCEMENTS_BATCH_LIMIT, 10, 1));

        if (missed.length > 0) {
          console.log(`Recovering ${missed.length} missed announcements...`);
          for (const ann of missed) {
            const queuedJob = await AnnouncementQueue.schedule(ann);
            if (!queuedJob) {
              const sent = await AnnouncementService.sendAnnouncement(this.client, ann);
              if (sent) {
                await AnnouncementService.processRecurring(ann);
              }
            }
          }
        }
      } catch (error) {
        console.error('Error recovering missed announcements:', error);
      }
    });
  },

  stopAll() {
    for (const [id, task] of this.cronTasks) {
      task.stop();
    }
    this.cronTasks.clear();
    this.started = false;
  },
};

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
      this.runHourlyTasks(client);
      this.checkScheduledAnnouncements(client);
      VoteRewardsService.processDueReminders(client).catch((error) => {
        console.error('Error processing initial vote reminders:', error);
      });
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
    try {
      const now = new Date();
      const pending = await ScheduledAnnouncement.find({
        status: 'pending',
        repeatInterval: { $in: ['none', 'daily', 'weekly', 'monthly'] },
        scheduledFor: { $lte: now },
      });

      if (pending.length > 0) {
        console.log(`Processing ${pending.length} scheduled announcements...`);
      }

      for (const ann of pending) {
        if (ann.retryConfig?.retryCount > 0) {
          ann.retryConfig.retryCount = 0;
        }

        await AnnouncementQueue.schedule(ann);
      }
    } catch (error) {
      console.error('Error in checkScheduledAnnouncements:', error);
    }
  },

  scheduleMinuteTasks() {
    cron.schedule('* * * * *', () => {
      this.checkScheduledAnnouncements(this.client);
      PollService.checkEndedPolls(this.client);
      PollService.checkRecurringPolls(this.client);
      VoteRewardsService.processDueReminders(this.client).catch((error) => {
        console.error('Error processing vote reminders:', error);
      });
    }, { timezone: 'UTC' });
  },

  scheduleHourlyTasks() {
    cron.schedule('0 * * * *', () => {
      this.runHourlyTasks(this.client);
    }, { timezone: 'UTC' });
  },

  scheduleDailyTasks() {
    cron.schedule('0 0 * * *', () => {
      this.runDailyTasks(this.client);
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
    try {
      const missed = await ScheduledAnnouncement.find({
        status: 'pending',
        scheduledFor: { $lte: new Date() },
      });
      if (missed.length > 0) {
        console.log(`Recovering ${missed.length} missed announcements...`);
        for (const ann of missed) {
          await AnnouncementQueue.schedule(ann);
        }
      }
    } catch (error) {
      console.error('Error recovering missed announcements:', error);
    }
  },

  stopAll() {
    for (const [id, task] of this.cronTasks) {
      task.stop();
    }
    this.cronTasks.clear();
    this.started = false;
  },
};

import { RoleManager } from '../../services/roleManager.js';
import { AnnouncementService } from '../../services/AnnouncementService.js';
import { PollService } from '../../services/PollService.js';
import { ScheduledAnnouncement } from '../../models/ScheduledAnnouncement.js';
import { VoteRewardsService } from '../../services/VoteRewardsService.js';
import GrowthEngineService from '../../services/GrowthEngineService.js';
import BusinessReportService from '../../services/BusinessReportService.js';

export const Scheduler = {
  start(client) {
    console.log('⏰ Scheduler started');
    
    // Check for scheduled announcements and polls every minute
    setInterval(() => {
        this.checkScheduledAnnouncements(client);
        PollService.checkEndedPolls(client);
        PollService.checkRecurringPolls(client);
        VoteRewardsService.processDueReminders(client).catch((error) => {
            console.error('Error processing vote reminders:', error);
        });
    }, 60 * 1000);

    // Hourly tasks
    setInterval(() => this.runHourlyTasks(client), 60 * 60 * 1000);
    
    // Daily tasks (approx)
    setInterval(() => this.runDailyTasks(client), 24 * 60 * 60 * 1000);
    
    // Run immediately on startup (with slight delay to let bot login)
    setTimeout(() => {
        this.runHourlyTasks(client);
        this.checkScheduledAnnouncements(client);
        VoteRewardsService.processDueReminders(client).catch((error) => {
            console.error('Error processing initial vote reminders:', error);
        });
    }, 10000);
  },

  async checkScheduledAnnouncements(client) {
    try {
        const now = new Date();
        const pendingAnnouncements = await ScheduledAnnouncement.find({
            status: 'pending',
            scheduledFor: { $lte: now }
        });

        if (pendingAnnouncements.length > 0) {
            console.log(`Processing ${pendingAnnouncements.length} scheduled announcements...`);
        }

        for (const announcement of pendingAnnouncements) {
            const success = await AnnouncementService.sendAnnouncement(client, announcement);
            
            if (success) {
                if (announcement.repeatInterval && announcement.repeatInterval !== 'none') {
                    // Reschedule
                    const nextRun = AnnouncementService.calculateNextRun(
                        announcement.scheduledFor, 
                        announcement.repeatInterval, 
                        announcement.timezone
                    );
                    announcement.scheduledFor = nextRun;
                    // Keep status as pending for next run
                    // But we might want to log the "sent" instance?
                    // For now, just update the schedule.
                    console.log(`Rescheduled announcement ${announcement._id} to ${nextRun}`);
                } else {
                    announcement.status = 'sent';
                }
            } else {
                announcement.status = 'failed';
            }
            
            await announcement.save();
        }
    } catch (error) {
        console.error('Error in checkScheduledAnnouncements:', error);
    }
  },

  async runHourlyTasks(client) {
    console.log('⏰ Running hourly tasks...');
    await RoleManager.checkExpiredRoles(client);
    await GrowthEngineService.processDueWeeklyReports(client);
    await BusinessReportService.processDueReports(client);
  },

  async runDailyTasks(client) {
    console.log('⏰ Running daily tasks...');
    // Iterate all guilds
    for (const guild of client.guilds.cache.values()) {
        try {
            // Fetch all members (be careful with large servers, might need sharding logic later)
            const members = await guild.members.fetch(); 
            for (const member of members.values()) {
                if (member.user.bot) continue;
                await RoleManager.evaluateTimeInServerRules(guild, member);
            }
        } catch (err) {
            console.error(`Failed to process daily tasks for guild ${guild.name}:`, err);
        }
    }
  }
};

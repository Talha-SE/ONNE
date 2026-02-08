import { RoleManager } from '../../services/roleManager.js';

export const Scheduler = {
  start(client) {
    console.log('⏰ Scheduler started');
    
    // Hourly tasks
    setInterval(() => this.runHourlyTasks(client), 60 * 60 * 1000);
    
    // Daily tasks (approx)
    setInterval(() => this.runDailyTasks(client), 24 * 60 * 60 * 1000);
    
    // Run immediately on startup (with slight delay to let bot login)
    setTimeout(() => {
        this.runHourlyTasks(client);
    }, 10000);
  },

  async runHourlyTasks(client) {
    console.log('⏰ Running hourly tasks...');
    await RoleManager.checkExpiredRoles(client);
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

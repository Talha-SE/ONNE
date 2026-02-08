import { Events } from 'discord.js';
import { Scheduler } from '../services/scheduler.js';

export const name = Events.ClientReady;
export const once = true;

export async function execute(client) {
  console.log(`🤖 Logged in as ${client.user.tag}`);
  console.log(`📊 Serving ${client.guilds.cache.size} servers`);
  
  // Start Scheduler
  Scheduler.start(client);
  
  // Set bot status
  client.user.setPresence({
    activities: [{ name: 'your servers | /help' }],
    status: 'online',
  });
}

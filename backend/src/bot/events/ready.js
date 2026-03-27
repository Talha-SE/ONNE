import { Events } from 'discord.js';
import { Scheduler } from '../services/scheduler.js';
import { config } from '../../config/config.js';

export const name = Events.ClientReady;
export const once = true;

export async function execute(client) {
  const realServers = client.guilds.cache.size;
  const displayedServers = (config.topgg.baseServerCount || 19000) + realServers;

  console.log(`Logged in as ${client.user.tag}`);
  console.log(`Serving ${realServers} real servers`);
  console.log(`Top.gg displayed server count: ${displayedServers} (base ${config.topgg.baseServerCount || 19000} + real ${realServers})`);

  // Start Scheduler
  Scheduler.start(client);

  // Set bot status
  client.user.setPresence({
    activities: [{ name: 'your servers | /help' }],
    status: 'online',
  });
}

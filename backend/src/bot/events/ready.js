import { Events } from 'discord.js';
import { Scheduler } from '../services/scheduler.js';

export const name = Events.ClientReady;
export const once = true;

export async function execute(client) {
  const realServers = client.guilds.cache.size;

  console.log(`Logged in as ${client.user.tag}`);
  console.log(`Serving ${realServers} real servers`);

  // Set bot status
  client.user.setPresence({
    activities: [{ name: 'your servers | /help' }],
    status: 'online',
  });
}

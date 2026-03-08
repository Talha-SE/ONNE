import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { AutoPoster } from 'topgg-autoposter';
import { config } from '../config/config.js';
import { loadCommands } from './handlers/commandHandler.js';
import { loadEvents } from './handlers/eventHandler.js';
import { RoleManager } from '../services/roleManager.js';
import SchedulerService from '../services/SchedulerService.js';

let client;

export async function startBot() {
  client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildPresences,
      GatewayIntentBits.GuildMessageReactions,
    ],
  });

  // Initialize commands collection
  client.commands = new Collection();

  // Load commands and events
  await loadCommands(client);
  await loadEvents(client);

  // Top.gg AutoPoster
  if (config.topgg.token && config.topgg.token.length > 20) {
    try {
      const ap = AutoPoster(config.topgg.token, client);
      ap.on('posted', () => {
        console.log('✅ Posted stats to Top.gg');
      });
      ap.on('error', (err) => {
        if (err.statusCode === 401 || err.message?.includes('401')) {
          console.warn('⚠️ Top.gg AutoPoster: Unauthorized (Invalid Token). Please check your TOPGG_TOKEN in .env');
        } else {
          console.error('❌ Top.gg AutoPoster Error:', err);
        }
      });
    } catch (err) {
      console.error('❌ Failed to initialize Top.gg AutoPoster:', err);
    }
  }

  // Start Role Manager Scheduler (Every 1 hour)
  setInterval(() => {
    RoleManager.checkExpiredRoles(client);
    RoleManager.checkTimeBasedRoles(client);
  }, 60 * 60 * 1000);

  // Start Bridge Scheduler
  SchedulerService.start(client);

  // Login to Discord
  await client.login(config.discord.token);

  return client;
}

export function getClient() {
  return client;
}

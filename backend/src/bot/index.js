import { Client, GatewayIntentBits, Collection, Options } from 'discord.js';
import { AutoPoster } from 'topgg-autoposter';
import { config } from '../config/config.js';
import { loadCommands } from './handlers/commandHandler.js';
import { loadEvents } from './handlers/eventHandler.js';
import { RoleManager } from '../services/roleManager.js';
import SchedulerService from '../services/SchedulerService.js';
import CleanupService from '../services/CleanupService.js';

let client;
const TOPGG_BASE_SERVER_COUNT = config.topgg.baseServerCount;
const TOPGG_POST_INTERVAL_MS = config.topgg.postIntervalMs;
let topggUnauthorizedHandled = false;

function getDisplayedServerCount(botClient) {
  return TOPGG_BASE_SERVER_COUNT + botClient.guilds.cache.size;
}

export async function startBot() {
  const intents = [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
  ];

  if (config.discord.enablePresences) {
    intents.push(GatewayIntentBits.GuildPresences);
  }

  client = new Client({
    intents,
    makeCache: Options.cacheWithLimits({
      MessageManager: config.discord.messageCacheMaxSize,
      PresenceManager: config.discord.enablePresences ? 100 : 0,
      ReactionManager: 0,
      ReactionUserManager: 0,
      GuildMemberManager: {
        maxSize: config.discord.memberCacheLimit,
        keepOverLimit: (member) => member.id === member.client.user.id,
      },
    }),
    sweepers: {
      messages: {
        interval: 300,
        lifetime: config.discord.messageCacheLifetimeSeconds,
      },
    },
  });

  // Initialize commands collection
  client.commands = new Collection();

  // Load commands and events
  await loadCommands(client);
  await loadEvents(client);

  // Top.gg AutoPoster
  if (config.topgg.token && config.topgg.token.length > 20) {
    try {
      const ap = AutoPoster(config.topgg.token, client, {
        interval: TOPGG_POST_INTERVAL_MS,
      });

      ap.getStats = async () => ({
        serverCount: getDisplayedServerCount(client),
        shardCount: client.shard?.count ?? 1,
      });

      ap.on('posted', (stats) => {
        const realServers = client.guilds.cache.size;
        const displayedServers = stats?.serverCount ?? getDisplayedServerCount(client);
        const nextPostMinutes = Math.round(TOPGG_POST_INTERVAL_MS / 60000);
        const timestamp = new Date().toISOString();

        console.log(
          `[Top.gg] ${timestamp} | Posted server stats | Real: ${realServers} | Base: ${TOPGG_BASE_SERVER_COUNT} | Displayed: ${displayedServers} | Next update: ${nextPostMinutes} min`
        );
      });

      ap.on('error', (err) => {
        const isUnauthorized = err?.statusCode === 401 || /401|unauthorized/i.test(String(err?.message || ''));

        if (isUnauthorized) {
          if (!topggUnauthorizedHandled) {
            topggUnauthorizedHandled = true;
            console.warn('Top.gg AutoPoster: Unauthorized (Invalid Token). Disabling AutoPoster until TOPGG_TOKEN is fixed.');
            ap.stop();
          }
          return;
        } else {
          console.error('Top.gg AutoPoster Error:', err);
        }
      });

      console.log(
        `Top.gg AutoPoster active | Interval: ${Math.round(TOPGG_POST_INTERVAL_MS / 60000)} min | Base server count: ${TOPGG_BASE_SERVER_COUNT}`
      );
    } catch (err) {
      console.error('Failed to initialize Top.gg AutoPoster:', err);
    }
  }

  // Start Role Manager Scheduler (Every 1 hour)
  setInterval(() => {
    RoleManager.checkExpiredRoles(client);
    RoleManager.checkTimeBasedRoles(client);
  }, 60 * 60 * 1000);

  // Start Bridge Scheduler
  SchedulerService.start(client);

  // Start Announcement Scheduler + Queue
  const { Scheduler } = await import('./services/scheduler.js');
  const { initQueue } = await import('../services/AnnouncementQueue.js');
  initQueue();
  Scheduler.start(client);

  // Start automated message cleanup scheduler
  CleanupService.start(client);

  // Start Automation Task Scheduler
  const { startAutomationScheduler } = await import('./services/automationScheduler.js');
  startAutomationScheduler(client);

  // Login to Discord
  await client.login(config.discord.token);

  return client;
}

export function getClient() {
  return client;
}

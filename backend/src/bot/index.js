import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { config } from '../config/config.js';
import { loadCommands } from './handlers/commandHandler.js';
import { loadEvents } from './handlers/eventHandler.js';
import { RoleManager } from '../services/roleManager.js';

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
      GatewayIntentBits.GuildMessagePolls,
    ],
  });

  // Initialize commands collection
  client.commands = new Collection();

  // Load commands and events
  await loadCommands(client);
  await loadEvents(client);

  // Start Role Manager Scheduler (Every 1 hour)
  setInterval(() => {
    RoleManager.checkExpiredRoles(client);
    RoleManager.checkTimeBasedRoles(client);
  }, 60 * 60 * 1000);

  // Login to Discord
  await client.login(config.discord.token);

  return client;
}

export function getClient() {
  return client;
}

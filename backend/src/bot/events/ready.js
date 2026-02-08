import { Events } from 'discord.js';
import { Api } from '@top-gg/sdk';
import { config } from '../../config/config.js';

export const name = Events.ClientReady;
export const once = true;

export async function execute(client) {
  console.log(`🤖 Logged in as ${client.user.tag}`);
  console.log(`📊 Serving ${client.guilds.cache.size} servers`);
  
  // Set bot status
  client.user.setPresence({
    activities: [{ name: 'your servers | /help' }],
    status: 'online',
  });

  // Top.gg Stats Posting
  if (config.topgg.token) {
    const topgg = new Api(config.topgg.token);
    
    const postStats = async () => {
      try {
        await topgg.postStats({
          serverCount: client.guilds.cache.size,
          shardId: client.shard?.ids[0],
          shardCount: client.options.shardCount || 1
        });
        console.log('✅ Posted stats to Top.gg');
      } catch (error) {
        if (error.statusCode === 401) {
          console.warn('⚠️ Top.gg Token Invalid (401 Unauthorized). Check TOPGG_TOKEN in .env');
        } else {
          console.error('❌ Top.gg Stats Post Error:', error.message);
        }
      }
    };

    // Post immediately and then every 30 mins
    postStats();
    setInterval(postStats, 30 * 60 * 1000);
  }
}

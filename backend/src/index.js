import 'dotenv/config';
import { startBot } from './bot/index.js';
import { startAPI } from './api/server.js';
import { connectDatabase } from './config/database.js';
import { BackupSchedulerService } from './services/BackupSchedulerService.js';

async function start() {
  console.log('🌸 Starting Saya...');

  try {
    // Connect to MongoDB
    await connectDatabase();
    console.log('✅ Database connected');

    // Start Discord Bot (do not block API server if gateway fails)
    try {
      await startBot();
      console.log('✅ Discord bot started');
    } catch (botError) {
      console.error('⚠️ Discord bot failed to start (API server will still start):', botError.message || botError);
    }
    
    // Init Backup Scheduler
    BackupSchedulerService.init();
    console.log('✅ Backup Scheduler started');

    // Start API Server
    await startAPI();
    console.log('✅ API server started');

    console.log('🎉 Saya is fully operational!');
  } catch (error) {
    console.error('❌ Failed to start Saya:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled rejection:', error);
});

start();

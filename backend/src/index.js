import 'dotenv/config';
import { startBot } from './bot/index.js';
import { startAPI } from './api/server.js';
import { connectDatabase } from './config/database.js';
import { BackupSchedulerService } from './services/BackupSchedulerService.js';

async function start() {
  console.log('ðŸŒ¸ Starting Saya...');

  try {
    // Connect to MongoDB
    await connectDatabase();
    console.log('âœ… Database connected');

    // Start Discord Bot
    await startBot();
    console.log('âœ… Discord bot started');
    
    // Init Backup Scheduler
    BackupSchedulerService.init();
    console.log('âœ… Backup Scheduler started');

    // Start API Server
    await startAPI();
    console.log('âœ… API server started');

    console.log('ðŸŽ‰ Saya is fully operational!');
  } catch (error) {
    console.error('âŒ Failed to start Saya:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nðŸ‘‹ Shutting down gracefully...');
  process.exit(0);
});

process.on('unhandledRejection', (error) => {
  console.error('âŒ Unhandled rejection:', error);
});

start();

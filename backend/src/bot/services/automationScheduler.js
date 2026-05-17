import cron from 'node-cron';
import { AutoTask } from '../../models/AutoTask.js';
import { AutoPostService } from '../../services/AutoPostService.js';

const activeTasks = new Map();
let clientRef = null;
let reloadInterval = null;

async function executeTask(taskDoc) {
  const guild = clientRef.guilds.cache.get(taskDoc.guildId);
  if (!guild) return;

  const channel = guild.channels.cache.get(taskDoc.channelId);
  if (!channel) {
    await AutoTask.updateOne(
      { _id: taskDoc._id },
      { $set: { lastRunStatus: 'failed', lastError: 'Channel not found', lastRunAt: new Date() } }
    );
    return;
  }

  try {
    const isAiTask = taskDoc.taskType === 'ai_post' || taskDoc.taskType === 'ai_discussion';
    let content = taskDoc.messageContent;

    if (isAiTask) {
      const generated = await AutoPostService.generatePostContent(taskDoc);
      if (generated) content = generated;
    }

    await channel.send(content);

    await AutoTask.updateOne(
      { _id: taskDoc._id },
      {
        $set: { lastRunStatus: 'success', lastRunAt: new Date(), lastError: null },
        $inc: { runCount: 1 },
      }
    );
  } catch (err) {
    console.error(`[AutoTask ${taskDoc._id}] Execution error:`, err.message);
    await AutoTask.updateOne(
      { _id: taskDoc._id },
      { $set: { lastRunStatus: 'failed', lastError: err.message, lastRunAt: new Date() } }
    );
  }
}

async function registerTask(taskDoc) {
  const id = taskDoc._id.toString();
  unregisterTask(id);

  if (!taskDoc.enabled) return;
  if (!cron.validate(taskDoc.cronExpression)) return;

  const scheduledTask = cron.schedule(taskDoc.cronExpression, () => {
    executeTask(taskDoc);
  }, {
    scheduled: true,
    timezone: taskDoc.timezone || 'UTC',
  });

  activeTasks.set(id, { scheduledTask });
}

function unregisterTask(id) {
  if (activeTasks.has(id)) {
    activeTasks.get(id).scheduledTask.stop();
    activeTasks.delete(id);
  }
}

async function reloadAllTasks() {
  const knownIds = new Set(activeTasks.keys());

  try {
    const tasks = await AutoTask.find();

    for (const taskDoc of tasks) {
      const id = taskDoc._id.toString();
      knownIds.delete(id);

      const existing = activeTasks.get(id);
      const needsUpdate = !existing || existing.enabled !== taskDoc.enabled;

      if (needsUpdate) {
        await registerTask(taskDoc);
      }
    }

    for (const id of knownIds) {
      unregisterTask(id);
    }
  } catch (err) {
    console.error('[AutomationScheduler] Reload error:', err);
  }
}

export function startAutomationScheduler(client) {
  clientRef = client;

  reloadAllTasks();

  reloadInterval = setInterval(() => {
    reloadAllTasks();
  }, 30000);

  console.log('[AutomationScheduler] Started — per-task cron scheduling with 30s reload');
}

export function stopAutomationScheduler() {
  for (const [id, entry] of activeTasks) {
    entry.scheduledTask.stop();
  }
  activeTasks.clear();

  if (reloadInterval) {
    clearInterval(reloadInterval);
    reloadInterval = null;
  }

  console.log('[AutomationScheduler] Stopped');
}

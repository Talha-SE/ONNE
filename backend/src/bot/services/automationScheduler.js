import cron from 'node-cron';
import { AutoTask } from '../../models/AutoTask.js';
import { AutoPostService } from '../../services/AutoPostService.js';

const activeTasks = new Map();
const taskRuns = new Map();
let clientRef = null;
let reloadInterval = null;
let reloadInProgress = false;
const RELOAD_INTERVAL_MS = Math.max(60000, Number(process.env.AUTOMATION_SCHEDULER_RELOAD_MS) || 300000);
const TASK_FIELDS = '_id guildId channelId enabled cronExpression timezone taskType messageContent prompt topic customPrompt generatedBy settings';

function getTaskSignature(taskDoc) {
  const updated = taskDoc?.updatedAt ? new Date(taskDoc.updatedAt).getTime() : 0;
  return [
    Boolean(taskDoc.enabled),
    String(taskDoc.cronExpression || ''),
    String(taskDoc.timezone || 'UTC'),
    updated,
  ].join('|');
}

async function executeTask(taskId) {
  if (taskRuns.has(taskId)) return;
  taskRuns.set(taskId, true);

  try {
    const taskDoc = await AutoTask.findById(taskId).select(TASK_FIELDS).lean();
    if (!taskDoc?.enabled) return;

    const guild = clientRef.guilds.cache.get(taskDoc.guildId);
    if (!guild) return;

    const channel = guild.channels.cache.get(taskDoc.channelId);
    if (!channel) {
      await AutoTask.updateOne(
        { _id: taskId },
        { $set: { lastRunStatus: 'failed', lastError: 'Channel not found', lastRunAt: new Date() } }
      );
      return;
    }

    const isAiTask = taskDoc.taskType === 'ai_post' || taskDoc.taskType === 'ai_discussion';
    let content = taskDoc.messageContent;

    if (isAiTask) {
      const generated = await AutoPostService.generatePostContent(taskDoc);
      if (generated) content = generated;
    }

    await channel.send(content);

    await AutoTask.updateOne(
      { _id: taskId },
      {
        $set: { lastRunStatus: 'success', lastRunAt: new Date(), lastError: null },
        $inc: { runCount: 1 },
      }
    );
  } catch (err) {
    console.error(`[AutoTask ${taskId}] Execution error:`, err.message);
    await AutoTask.updateOne(
      { _id: taskId },
      { $set: { lastRunStatus: 'failed', lastError: err.message, lastRunAt: new Date() } }
    );
  } finally {
    taskRuns.delete(taskId);
  }
}

async function registerTask(taskDoc) {
  const id = taskDoc._id.toString();
  unregisterTask(id);

  if (!taskDoc.enabled) return;
  if (!cron.validate(taskDoc.cronExpression)) return;

  const signature = getTaskSignature(taskDoc);
  const scheduledTask = cron.schedule(taskDoc.cronExpression, () => {
    executeTask(id).catch((err) => {
      console.error(`[AutomationScheduler] Task ${id} execution failed:`, err);
    });
  }, {
    scheduled: true,
    timezone: taskDoc.timezone || 'UTC',
  });

  activeTasks.set(id, { scheduledTask, signature });
}

function unregisterTask(id) {
  if (activeTasks.has(id)) {
    activeTasks.get(id).scheduledTask.stop();
    activeTasks.delete(id);
  }
}

async function reloadAllTasks() {
  if (reloadInProgress) return;
  reloadInProgress = true;

  const knownIds = new Set(activeTasks.keys());

  try {
    const tasks = await AutoTask.find().select(`${TASK_FIELDS} updatedAt`).lean();

    for (const taskDoc of tasks) {
      const id = taskDoc._id.toString();
      knownIds.delete(id);

      const existing = activeTasks.get(id);
      const needsUpdate = !existing || existing.signature !== getTaskSignature(taskDoc);

      if (needsUpdate) {
        await registerTask(taskDoc);
      }
    }

    for (const id of knownIds) {
      unregisterTask(id);
    }
  } catch (err) {
    console.error('[AutomationScheduler] Reload error:', err);
  } finally {
    reloadInProgress = false;
  }
}

export function startAutomationScheduler(client) {
  clientRef = client;

  if (reloadInterval) {
    clearInterval(reloadInterval);
    reloadInterval = null;
  }

  void reloadAllTasks();

  reloadInterval = setInterval(() => {
    void reloadAllTasks();
  }, RELOAD_INTERVAL_MS);

  reloadInterval.unref?.();

  console.log(`[AutomationScheduler] Started — per-task cron scheduling with ${Math.round(RELOAD_INTERVAL_MS / 1000)}s reload`);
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

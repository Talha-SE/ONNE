const MAX_CODES = 1000;
const CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export const verificationCodes = new Map();

// Periodic cleanup: every 60 seconds, purge all expired entries
const _cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [userId, entry] of verificationCodes) {
    if (now - entry.createdAt >= CODE_TTL_MS) {
      verificationCodes.delete(userId);
    }
  }
}, 60 * 1000);

// Allow the process to exit even if this interval is still scheduled
if (_cleanupInterval.unref) _cleanupInterval.unref();

export function generateCode(userId) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No I, 1, O, 0 to avoid confusion
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  verificationCodes.set(userId, { code, createdAt: Date.now() });

  // Back-pressure: if the map exceeds MAX_CODES, evict the oldest half
  if (verificationCodes.size > MAX_CODES) {
    const keysToDelete = [...verificationCodes.keys()].slice(0, Math.floor(MAX_CODES / 2));
    keysToDelete.forEach(key => verificationCodes.delete(key));
  }

  return code;
}

export function verifyCode(userId, input) {
  const entry = verificationCodes.get(userId);
  if (!entry) return false;
  // Case insensitive comparison
  const isValid = entry.code.toUpperCase() === input.trim().toUpperCase();
  if (isValid) verificationCodes.delete(userId);
  return isValid;
}

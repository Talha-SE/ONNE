export const verificationCodes = new Map();

export function generateCode(userId) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No I, 1, O, 0 to avoid confusion
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  verificationCodes.set(userId, code);
  // Expire after 10 minutes
  setTimeout(() => verificationCodes.delete(userId), 10 * 60 * 1000);
  return code;
}

export function verifyCode(userId, input) {
  const expected = verificationCodes.get(userId);
  if (!expected) return false;
  // Case insensitive comparison
  const isValid = expected.toUpperCase() === input.trim().toUpperCase();
  if (isValid) verificationCodes.delete(userId);
  return isValid;
}

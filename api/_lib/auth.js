import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  // Fail loudly in production; allow a dev fallback only when explicitly set
  console.warn('JWT_SECRET is not set');
}

export function signToken(userId) {
  if (!JWT_SECRET) throw new Error('JWT_SECRET not configured');
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '30d' });
}

export function verifyToken(token) {
  if (!JWT_SECRET) throw new Error('JWT_SECRET not configured');
  return jwt.verify(token, JWT_SECRET);
}

export async function hashPassword(pw) {
  return bcrypt.hash(String(pw), 10);
}

export async function checkPassword(pw, hash) {
  return bcrypt.compare(String(pw), hash);
}

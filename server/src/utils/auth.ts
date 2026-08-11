import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { Role } from '../types.js';

export function hashPassword(password: string) {
  return bcrypt.hashSync(password, 10);
}

export function comparePassword(password: string, hash: string) {
  return bcrypt.compareSync(password, hash);
}

export function signToken(payload: { id: number; email: string; role: Role }) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: '8h' });
}

export function verifyToken(token: string) {
  return jwt.verify(token, env.jwtSecret) as { id: number; email: string; role: Role };
}

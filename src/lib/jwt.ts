import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export type Role = 'customer' | 'store_manager' | 'admin';

export interface AccessPayload {
  sub: number;
  role: Role;
}

export interface RefreshPayload {
  sub: number;
}

export function signAccessToken(payload: AccessPayload): string {
  const opts: SignOptions = { expiresIn: env.ACCESS_TOKEN_TTL as SignOptions['expiresIn'] };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, opts);
}

export function verifyAccessToken(token: string): AccessPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as unknown as AccessPayload;
  return { sub: decoded.sub, role: decoded.role };
}

export function signRefreshToken(payload: RefreshPayload): string {
  const opts: SignOptions = { expiresIn: env.REFRESH_TOKEN_TTL as SignOptions['expiresIn'] };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, opts);
}

export function verifyRefreshToken(token: string): RefreshPayload {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as unknown as RefreshPayload;
  return { sub: decoded.sub };
}

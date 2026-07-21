import crypto from 'crypto';
import { prisma } from '../../config/db';
import { hashPassword, verifyPassword } from '../../lib/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken, Role } from '../../lib/jwt';
import { AppError, BadRequest, Conflict, Unauthorized } from '../../lib/errors';
import { env } from '../../config/env';
import type { RegisterInput, LoginInput } from './auth.schemas';

const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

/** Convert a TTL string like "30d", "15m", "24h", "3600s" to an expiry Date. */
function ttlToDate(ttl: string): Date {
  const match = /^(\d+)\s*([smhd])?$/.exec(ttl.trim());
  const now = Date.now();
  if (!match) return new Date(now + 30 * 24 * 3600 * 1000);
  const n = Number(match[1]);
  const unit = match[2] ?? 's';
  const mult = unit === 's' ? 1000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
  return new Date(now + n * mult);
}

export interface UserRow {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  dateOfBirth?: Date | null;
  ageVerifiedAt?: Date | null;
}

export function publicUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone,
    role: u.role,
    dateOfBirth: u.dateOfBirth ? u.dateOfBirth.toISOString().slice(0, 10) : null,
    ageVerifiedAt: u.ageVerifiedAt ? u.ageVerifiedAt.toISOString() : null,
  };
}

/** Legal drinking age enforced by the app's age gate. */
export const MIN_AGE = 21;

export function ageFromDob(dob: Date): number {
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDelta = now.getUTCMonth() - dob.getUTCMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getUTCDate() < dob.getUTCDate())) age -= 1;
  return age;
}

async function issueTokens(userId: number, role: Role) {
  const accessToken = signAccessToken({ sub: userId, role });
  const refreshToken = signRefreshToken({ sub: userId });
  await prisma.refreshToken.create({
    data: { userId, tokenHash: sha256(refreshToken), expiresAt: ttlToDate(env.REFRESH_TOKEN_TTL) },
  });
  return { accessToken, refreshToken };
}

export const authService = {
  async register(input: RegisterInput) {
    const email = input.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw Conflict('Email already registered');

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(input.password),
        fullName: input.fullName,
        phone: input.phone ?? null,
        role: 'customer',
      },
    });
    const tokens = await issueTokens(user.id, user.role);
    return { user: publicUser(user), ...tokens };
  },

  async login(input: LoginInput) {
    const email = input.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) throw Unauthorized('Invalid credentials');
    const ok = await verifyPassword(input.password, user.passwordHash);
    if (!ok) throw Unauthorized('Invalid credentials');
    const tokens = await issueTokens(user.id, user.role);
    return { user: publicUser(user), ...tokens };
  },

  async refresh(refreshToken: string) {
    let payload: { sub: number };
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw Unauthorized('Invalid refresh token');
    }
    const tokenHash = sha256(refreshToken);
    const stored = await prisma.refreshToken.findFirst({
      where: { userId: payload.sub, tokenHash },
    });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw Unauthorized('Invalid refresh token');
    }
    // Rotate: revoke the used token and issue a fresh pair.
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) throw Unauthorized('Invalid refresh token');
    const tokens = await issueTokens(user.id, user.role);
    return { user: publicUser(user), ...tokens };
  },

  async logout(refreshToken: string) {
    const tokenHash = sha256(refreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  },

  async me(userId: number) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw Unauthorized();
    return publicUser(user);
  },

  /** Records the user's DOB and marks them age-verified, or rejects if underage. */
  async setAgeVerification(userId: number, dateOfBirth: string) {
    const dob = new Date(`${dateOfBirth}T00:00:00.000Z`);
    if (Number.isNaN(dob.getTime()) || dob > new Date()) throw BadRequest('Invalid date of birth');
    if (ageFromDob(dob) < MIN_AGE) {
      throw new AppError(403, 'UNDERAGE', `You must be at least ${MIN_AGE} years old to use this app`);
    }
    const user = await prisma.user.update({
      where: { id: userId },
      data: { dateOfBirth: dob, ageVerifiedAt: new Date() },
    });
    return publicUser(user);
  },
};

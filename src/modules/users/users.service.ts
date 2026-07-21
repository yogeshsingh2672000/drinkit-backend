import { Prisma, Address } from '@prisma/client';
import { prisma } from '../../config/db';
import { AppError, BadRequest, NotFound } from '../../lib/errors';
import { publicUser, ageFromDob, MIN_AGE } from '../auth/auth.service';
import type { UpdateProfileInput, CreateAddressInput, UpdateAddressInput } from './users.schemas';

function toAddressView(a: Address) {
  return {
    id: a.id,
    label: a.label,
    contactName: a.contactName,
    contactPhone: a.contactPhone,
    line1: a.line1,
    line2: a.line2,
    city: a.city,
    state: a.state,
    pincode: a.pincode,
    isDefault: a.isDefault,
  };
}

export const usersService = {
  /** Updates the caller's own name/phone/DOB. Changing DOB re-checks the 21+ gate. */
  async updateProfile(userId: number, input: UpdateProfileInput) {
    const data: Prisma.UserUpdateInput = {};
    if (input.fullName !== undefined) data.fullName = input.fullName;
    if (input.phone !== undefined) data.phone = input.phone && input.phone.length ? input.phone : null;
    if (input.dateOfBirth !== undefined) {
      const dob = new Date(`${input.dateOfBirth}T00:00:00.000Z`);
      if (Number.isNaN(dob.getTime()) || dob > new Date()) throw BadRequest('Invalid date of birth');
      if (ageFromDob(dob) < MIN_AGE) {
        throw new AppError(403, 'UNDERAGE', `You must be at least ${MIN_AGE} years old to use this app`);
      }
      data.dateOfBirth = dob;
      data.ageVerifiedAt = new Date();
    }
    const user = await prisma.user.update({ where: { id: userId }, data });
    return publicUser(user);
  },

  async listAddresses(userId: number) {
    const rows = await prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
    });
    return rows.map(toAddressView);
  },

  async createAddress(userId: number, input: CreateAddressInput) {
    return prisma.$transaction(async (tx) => {
      const count = await tx.address.count({ where: { userId } });
      // The first address is always the default; otherwise honour the flag.
      const makeDefault = input.isDefault === true || count === 0;
      if (makeDefault) {
        await tx.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
      }
      const addr = await tx.address.create({
        data: {
          userId,
          label: input.label ?? null,
          contactName: input.contactName,
          contactPhone: input.contactPhone,
          line1: input.line1,
          line2: input.line2 ?? null,
          city: input.city,
          state: input.state ?? null,
          pincode: input.pincode,
          isDefault: makeDefault,
        },
      });
      return toAddressView(addr);
    });
  },

  async updateAddress(userId: number, id: number, input: UpdateAddressInput) {
    const existing = await prisma.address.findFirst({ where: { id, userId } });
    if (!existing) throw NotFound('Address not found');
    return prisma.$transaction(async (tx) => {
      if (input.isDefault === true) {
        await tx.address.updateMany({
          where: { userId, isDefault: true, NOT: { id } },
          data: { isDefault: false },
        });
      }
      const data: Prisma.AddressUpdateInput = {};
      if (input.label !== undefined) data.label = input.label ?? null;
      if (input.contactName !== undefined) data.contactName = input.contactName;
      if (input.contactPhone !== undefined) data.contactPhone = input.contactPhone;
      if (input.line1 !== undefined) data.line1 = input.line1;
      if (input.line2 !== undefined) data.line2 = input.line2 ?? null;
      if (input.city !== undefined) data.city = input.city;
      if (input.state !== undefined) data.state = input.state ?? null;
      if (input.pincode !== undefined) data.pincode = input.pincode;
      if (input.isDefault !== undefined) data.isDefault = input.isDefault;
      const addr = await tx.address.update({ where: { id }, data });
      return toAddressView(addr);
    });
  },

  async deleteAddress(userId: number, id: number) {
    const existing = await prisma.address.findFirst({ where: { id, userId } });
    if (!existing) throw NotFound('Address not found');
    await prisma.$transaction(async (tx) => {
      await tx.address.delete({ where: { id } });
      // If we removed the default, promote the next most-recent address.
      if (existing.isDefault) {
        const next = await tx.address.findFirst({ where: { userId }, orderBy: { updatedAt: 'desc' } });
        if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
      }
    });
    return { success: true };
  },

  async setDefaultAddress(userId: number, id: number) {
    const existing = await prisma.address.findFirst({ where: { id, userId } });
    if (!existing) throw NotFound('Address not found');
    await prisma.$transaction(async (tx) => {
      await tx.address.updateMany({
        where: { userId, isDefault: true, NOT: { id } },
        data: { isDefault: false },
      });
      await tx.address.update({ where: { id }, data: { isDefault: true } });
    });
    return usersService.listAddresses(userId);
  },
};

import { Request, Response } from 'express';
import { usersService } from './users.service';
import type { UpdateProfileInput, CreateAddressInput, UpdateAddressInput } from './users.schemas';

export const usersController = {
  async updateMe(req: Request, res: Response) {
    const { body } = res.locals.validated as { body: UpdateProfileInput };
    res.json(await usersService.updateProfile(req.user!.id, body));
  },

  async listAddresses(req: Request, res: Response) {
    res.json({ items: await usersService.listAddresses(req.user!.id) });
  },

  async createAddress(req: Request, res: Response) {
    const { body } = res.locals.validated as { body: CreateAddressInput };
    res.status(201).json(await usersService.createAddress(req.user!.id, body));
  },

  async updateAddress(req: Request, res: Response) {
    const { params, body } = res.locals.validated as {
      params: { id: number };
      body: UpdateAddressInput;
    };
    res.json(await usersService.updateAddress(req.user!.id, params.id, body));
  },

  async deleteAddress(req: Request, res: Response) {
    const { params } = res.locals.validated as { params: { id: number } };
    res.json(await usersService.deleteAddress(req.user!.id, params.id));
  },

  async setDefaultAddress(req: Request, res: Response) {
    const { params } = res.locals.validated as { params: { id: number } };
    res.json({ items: await usersService.setDefaultAddress(req.user!.id, params.id) });
  },
};

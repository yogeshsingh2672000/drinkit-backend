import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { usersController } from './users.controller';
import {
  updateProfileSchema,
  createAddressSchema,
  updateAddressSchema,
  addressIdParam,
} from './users.schemas';

export const usersRouter = Router();

// All /users routes act on the authenticated caller ("me").
usersRouter.use(requireAuth);

usersRouter.patch('/me', validate({ body: updateProfileSchema }), usersController.updateMe);

usersRouter.get('/me/addresses', usersController.listAddresses);
usersRouter.post(
  '/me/addresses',
  validate({ body: createAddressSchema }),
  usersController.createAddress,
);
usersRouter.patch(
  '/me/addresses/:id',
  validate({ params: addressIdParam, body: updateAddressSchema }),
  usersController.updateAddress,
);
usersRouter.delete(
  '/me/addresses/:id',
  validate({ params: addressIdParam }),
  usersController.deleteAddress,
);
usersRouter.post(
  '/me/addresses/:id/default',
  validate({ params: addressIdParam }),
  usersController.setDefaultAddress,
);

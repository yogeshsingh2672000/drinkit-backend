import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { authLimiter } from '../../middleware/rateLimit';
import { authController } from './auth.controller';
import { registerSchema, loginSchema, refreshSchema, ageVerificationSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/register', authLimiter, validate({ body: registerSchema }), authController.register);
authRouter.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
authRouter.post('/refresh', validate({ body: refreshSchema }), authController.refresh);
authRouter.post('/logout', validate({ body: refreshSchema }), authController.logout);
authRouter.get('/me', requireAuth, authController.me);
authRouter.post(
  '/age-verification',
  requireAuth,
  validate({ body: ageVerificationSchema }),
  authController.ageVerification,
);

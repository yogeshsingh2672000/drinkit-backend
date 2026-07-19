import { Request, Response } from 'express';
import { authService } from './auth.service';
import type { RegisterInput, LoginInput, RefreshInput, AgeVerificationInput } from './auth.schemas';

export const authController = {
  async register(_req: Request, res: Response) {
    const { body } = res.locals.validated as { body: RegisterInput };
    const result = await authService.register(body);
    res.status(201).json(result);
  },

  async login(_req: Request, res: Response) {
    const { body } = res.locals.validated as { body: LoginInput };
    res.json(await authService.login(body));
  },

  async refresh(_req: Request, res: Response) {
    const { body } = res.locals.validated as { body: RefreshInput };
    res.json(await authService.refresh(body.refreshToken));
  },

  async logout(_req: Request, res: Response) {
    const { body } = res.locals.validated as { body: RefreshInput };
    res.json(await authService.logout(body.refreshToken));
  },

  async me(req: Request, res: Response) {
    res.json(await authService.me(req.user!.id));
  },

  async ageVerification(req: Request, res: Response) {
    const { body } = res.locals.validated as { body: AgeVerificationInput };
    res.json(await authService.setAgeVerification(req.user!.id, body.dateOfBirth));
  },
};

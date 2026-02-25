import { Request, Response, NextFunction } from 'express';
import { payoutService } from '../../core/payout.service';
import { successResponse } from '../../shared/response';
import { ValidationError } from '../../shared/errors';

export class PayoutController {

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { clientId, amount, pixKeyType, pixKey, description, idempotencyKey, externalReference } = req.body;
      if (!clientId || !amount || !pixKeyType || !pixKey || !idempotencyKey) {
        throw new ValidationError('clientId, amount, pixKeyType, pixKey and idempotencyKey are required');
      }
      if (amount <= 0) throw new ValidationError('Amount must be positive');

      const payout = await payoutService.create({
        clientId, amount, pixKeyType, pixKey, description, idempotencyKey, externalReference,
      });
      res.status(201).json(successResponse(payout));
    } catch (error) { next(error); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const payout = await payoutService.getById(req.params.id);
      res.json(successResponse(payout));
    } catch (error) { next(error); }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { clientId, status, page, perPage } = req.query;
      const result = await payoutService.list({
        clientId: clientId as string,
        status: status as string,
        page: page ? parseInt(page as string) : undefined,
        perPage: perPage ? parseInt(perPage as string) : undefined,
      });
      res.json(successResponse(result));
    } catch (error) { next(error); }
  }

  async process(req: Request, res: Response, next: NextFunction) {
    try {
      const payout = await payoutService.process(req.params.id);
      res.json(successResponse(payout));
    } catch (error) { next(error); }
  }

  async simulateSuccess(req: Request, res: Response, next: NextFunction) {
    try {
      const payout = await payoutService.confirmSuccess(req.params.id);
      res.json(successResponse(payout));
    } catch (error) { next(error); }
  }

  async simulateFailure(req: Request, res: Response, next: NextFunction) {
    try {
      const reason = req.body.reason || 'Simulated failure';
      const payout = await payoutService.confirmFailure(req.params.id, reason);
      res.json(successResponse(payout));
    } catch (error) { next(error); }
  }

  async webhook(req: Request, res: Response, next: NextFunction) {
    try {
      const payout = await payoutService.handleWebhook(req.body);
      res.json(successResponse(payout));
    } catch (error) { next(error); }
  }
}

export const payoutController = new PayoutController();

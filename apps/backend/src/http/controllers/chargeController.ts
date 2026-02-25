import { Request, Response, NextFunction } from 'express';
import { chargeService } from '../../core/charge.service';
import { successResponse } from '../../shared/response';
import { ValidationError } from '../../shared/errors';

export class ChargeController {

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { clientId, amount, description, expiresInSeconds, idempotencyKey, payerName, payerCpf, payerCnpj, externalReference } = req.body;
      if (!clientId || !amount || !idempotencyKey) {
        throw new ValidationError('clientId, amount and idempotencyKey are required');
      }
      if (amount <= 0) throw new ValidationError('Amount must be positive');

      const charge = await chargeService.create({
        clientId, amount, description, expiresInSeconds, idempotencyKey,
        payerName, payerCpf, payerCnpj, externalReference,
      });
      res.status(201).json(successResponse(charge));
    } catch (error) { next(error); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const charge = await chargeService.getById(req.params.id);
      res.json(successResponse(charge));
    } catch (error) { next(error); }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { clientId, status, page, perPage } = req.query;
      const result = await chargeService.list({
        clientId: clientId as string,
        status: status as string,
        page: page ? parseInt(page as string) : undefined,
        perPage: perPage ? parseInt(perPage as string) : undefined,
      });
      res.json(successResponse(result));
    } catch (error) { next(error); }
  }

  async webhook(req: Request, res: Response, next: NextFunction) {
    try {
      const charge = await chargeService.handleWebhook(req.body);
      res.json(successResponse(charge));
    } catch (error) { next(error); }
  }

  async simulatePayment(req: Request, res: Response, next: NextFunction) {
    try {
      const charge = await chargeService.confirmPayment(req.params.id);
      res.json(successResponse(charge));
    } catch (error) { next(error); }
  }
}

export const chargeController = new ChargeController();

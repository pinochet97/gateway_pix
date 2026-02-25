import { Request, Response, NextFunction } from 'express';
import { clientService } from '../../core/client.service';
import { ledgerService } from '../../core/ledger.service';
import { successResponse } from '../../shared/response';
import { ValidationError } from '../../shared/errors';

export class ClientController {

  async createPF(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, cpf, birthDate, email, phone, address } = req.body;
      if (!name || !cpf || !birthDate || !email) {
        throw new ValidationError('Missing required fields', {
          fields: ['name', 'cpf', 'birthDate', 'email are required'],
        });
      }
      const client = await clientService.createPF({ name, cpf, birthDate, email, phone, address });
      res.status(201).json(successResponse(client));
    } catch (error) { next(error); }
  }

  async createPJ(req: Request, res: Response, next: NextFunction) {
    try {
      const { companyName, cnpj, legalRepresentative, email, phone, address } = req.body;
      if (!companyName || !cnpj || !legalRepresentative || !email) {
        throw new ValidationError('Missing required fields');
      }
      const client = await clientService.createPJ({ companyName, cnpj, legalRepresentative, email, phone, address });
      res.status(201).json(successResponse(client));
    } catch (error) { next(error); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const client = await clientService.getById(req.params.id);
      res.json(successResponse(client));
    } catch (error) { next(error); }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, perPage, status, kycStatus, type, search } = req.query;
      const result = await clientService.list({
        page: page ? parseInt(page as string) : undefined,
        perPage: perPage ? parseInt(perPage as string) : undefined,
        status: status as string,
        kycStatus: kycStatus as string,
        type: type as string,
        search: search as string,
      });
      res.json(successResponse(result));
    } catch (error) { next(error); }
  }

  async reviewKYC(req: Request, res: Response, next: NextFunction) {
    try {
      const { decision, reason, notes } = req.body;
      if (!decision || !['APPROVED', 'APPROVED_LIMITED', 'REJECTED'].includes(decision)) {
        throw new ValidationError('Invalid decision');
      }
      const adminId = (req as unknown as { user: { id: string } }).user.id;
      const client = await clientService.reviewKYC({
        clientId: req.params.id,
        decision,
        reason,
        notes,
        reviewedBy: adminId,
      });
      res.json(successResponse(client));
    } catch (error) { next(error); }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, reason } = req.body;
      if (!status) throw new ValidationError('Status is required');
      const adminId = (req as unknown as { user: { id: string } }).user.id;
      const client = await clientService.updateStatus(req.params.id, status, adminId, reason);
      res.json(successResponse(client));
    } catch (error) { next(error); }
  }

  async getBalance(req: Request, res: Response, next: NextFunction) {
    try {
      const balance = await ledgerService.getBalance(req.params.id);
      res.json(successResponse(balance));
    } catch (error) { next(error); }
  }

  async getStatement(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, perPage, startDate, endDate } = req.query;
      const result = await ledgerService.getStatement(req.params.id, {
        page: page ? parseInt(page as string) : undefined,
        perPage: perPage ? parseInt(perPage as string) : undefined,
        startDate: startDate as string,
        endDate: endDate as string,
      });
      res.json(successResponse(result));
    } catch (error) { next(error); }
  }
}

export const clientController = new ClientController();

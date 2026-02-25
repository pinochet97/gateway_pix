import { Request, Response, NextFunction } from 'express';
import { auditService } from '../../core/audit.service';
import { successResponse } from '../../shared/response';

export class AuditController {

  async search(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, perPage, actorType, action, resourceType, startDate, endDate } = req.query;
      const result = await auditService.search({
        page: page ? parseInt(page as string) : undefined,
        perPage: perPage ? parseInt(perPage as string) : undefined,
        actorType: actorType as string,
        action: action as string,
        resourceType: resourceType as string,
        startDate: startDate as string,
        endDate: endDate as string,
      });
      res.json(successResponse(result));
    } catch (error) { next(error); }
  }

  async getByResource(req: Request, res: Response, next: NextFunction) {
    try {
      const { resourceType, resourceId } = req.params;
      const entries = await auditService.getByResource(resourceType, resourceId);
      res.json(successResponse({ entries }));
    } catch (error) { next(error); }
  }
}

export const auditController = new AuditController();

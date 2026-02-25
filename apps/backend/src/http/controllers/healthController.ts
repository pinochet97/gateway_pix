import { Request, Response } from 'express';
import { getPool } from '../../config';
import { sendSuccess } from '../../shared/response';

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  uptime: number;
  timestamp: string;
  checks: {
    database: { status: string; latency?: number };
    memory: { used: number; total: number; percentage: number };
  };
}

export async function healthCheck(_req: Request, res: Response): Promise<void> {
  const startTime = Date.now();
  let dbStatus = 'healthy';
  let dbLatency = 0;

  // Check database
  try {
    const dbStart = Date.now();
    const client = await getPool().connect();
    await client.query('SELECT 1');
    client.release();
    dbLatency = Date.now() - dbStart;
    dbStatus = 'healthy';
  } catch {
    dbStatus = 'unhealthy';
  }

  // Check memory
  const memUsage = process.memoryUsage();
  const totalMem = memUsage.heapTotal;
  const usedMem = memUsage.heapUsed;
  const memPercentage = Math.round((usedMem / totalMem) * 100);

  const overallStatus = dbStatus === 'healthy' ? 'healthy' : 'degraded';

  const health: HealthStatus = {
    status: overallStatus,
    version: '1.0.0',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    checks: {
      database: {
        status: dbStatus,
        ...(dbStatus === 'healthy' && { latency: dbLatency }),
      },
      memory: {
        used: Math.round(usedMem / 1024 / 1024),
        total: Math.round(totalMem / 1024 / 1024),
        percentage: memPercentage,
      },
    },
  };

  const statusCode = overallStatus === 'healthy' ? 200 : 503;
  sendSuccess(res, health, statusCode);
}

export async function readinessCheck(_req: Request, res: Response): Promise<void> {
  try {
    const client = await getPool().connect();
    await client.query('SELECT 1');
    client.release();
    sendSuccess(res, { ready: true });
  } catch {
    res.status(503).json({ success: false, data: { ready: false } });
  }
}

export async function livenessCheck(_req: Request, res: Response): Promise<void> {
  sendSuccess(res, { alive: true });
}

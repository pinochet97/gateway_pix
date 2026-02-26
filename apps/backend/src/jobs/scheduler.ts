import { logger } from '../config';

export interface Job {
  name: string;
  intervalMs: number;
  handler: () => Promise<void>;
  lastRun?: Date;
  isRunning: boolean;
  runCount: number;
  errorCount: number;
}

/**
 * JobScheduler - Gerenciador de jobs recorrentes.
 * 
 * Executa tarefas em intervalos definidos:
 * - Retenção de saldo (D+1/D+2)
 * - Regras de antifraude
 * - Conciliação automática
 * - Auto-aprovação de payouts
 * - Expiração de cobranças
 */
export class JobScheduler {
  private jobs: Map<string, Job> = new Map();
  private timers: Map<string, NodeJS.Timeout> = new Map();
  private started = false;

  register(name: string, intervalMs: number, handler: () => Promise<void>): void {
    this.jobs.set(name, {
      name,
      intervalMs,
      handler,
      isRunning: false,
      runCount: 0,
      errorCount: 0,
    });
    logger.info({ job: name, intervalMs }, `Job registered: ${name}`);
  }

  start(): void {
    if (this.started) return;
    this.started = true;

    for (const [name, job] of this.jobs) {
      // Run immediately on first start
      this.runJob(job);

      // Then schedule recurring
      const timer = setInterval(() => this.runJob(job), job.intervalMs);
      this.timers.set(name, timer);
      logger.info({ job: name, intervalMinutes: job.intervalMs / 60000 }, `Job scheduled: ${name}`);
    }

    logger.info({ totalJobs: this.jobs.size }, 'All jobs started');
  }

  stop(): void {
    for (const [name, timer] of this.timers) {
      clearInterval(timer);
      logger.info({ job: name }, `Job stopped: ${name}`);
    }
    this.timers.clear();
    this.started = false;
    logger.info('All jobs stopped');
  }

  getStatus(): Array<{
    name: string;
    intervalMs: number;
    isRunning: boolean;
    lastRun?: string;
    runCount: number;
    errorCount: number;
  }> {
    return Array.from(this.jobs.values()).map(job => ({
      name: job.name,
      intervalMs: job.intervalMs,
      isRunning: job.isRunning,
      lastRun: job.lastRun?.toISOString(),
      runCount: job.runCount,
      errorCount: job.errorCount,
    }));
  }

  private async runJob(job: Job): Promise<void> {
    if (job.isRunning) {
      logger.warn({ job: job.name }, `Job already running, skipping: ${job.name}`);
      return;
    }

    job.isRunning = true;
    const startTime = Date.now();

    try {
      await job.handler();
      job.runCount++;
      job.lastRun = new Date();
      const duration = Date.now() - startTime;
      logger.info({ job: job.name, durationMs: duration, runCount: job.runCount }, `Job completed: ${job.name}`);
    } catch (error) {
      job.errorCount++;
      logger.error({ job: job.name, error, errorCount: job.errorCount }, `Job failed: ${job.name}`);
    } finally {
      job.isRunning = false;
    }
  }
}

export const jobScheduler = new JobScheduler();

import request from 'supertest';
import { app } from '../app';

// Mock the database pool
jest.mock('../config/database', () => ({
  getPool: () => ({
    connect: jest.fn().mockResolvedValue({
      query: jest.fn().mockResolvedValue({ rows: [{ now: new Date() }] }),
      release: jest.fn(),
    }),
    on: jest.fn(),
  }),
  testDatabaseConnection: jest.fn().mockResolvedValue(true),
  closeDatabasePool: jest.fn().mockResolvedValue(undefined),
}));

describe('Health Endpoints', () => {
  describe('GET /health', () => {
    it('should return health status with 200', async () => {
      const res = await request(app).get('/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('status');
      expect(res.body.data).toHaveProperty('version');
      expect(res.body.data).toHaveProperty('uptime');
      expect(res.body.data).toHaveProperty('timestamp');
      expect(res.body.data).toHaveProperty('checks');
      expect(res.body.data.checks).toHaveProperty('database');
      expect(res.body.data.checks).toHaveProperty('memory');
    });

    it('should include database check info', async () => {
      const res = await request(app).get('/health');

      expect(res.body.data.checks.database).toHaveProperty('status');
      expect(res.body.data.checks.database.status).toBe('healthy');
    });

    it('should include memory check info', async () => {
      const res = await request(app).get('/health');

      expect(res.body.data.checks.memory).toHaveProperty('used');
      expect(res.body.data.checks.memory).toHaveProperty('total');
      expect(res.body.data.checks.memory).toHaveProperty('percentage');
      expect(typeof res.body.data.checks.memory.percentage).toBe('number');
    });
  });

  describe('GET /health/live', () => {
    it('should return alive status', async () => {
      const res = await request(app).get('/health/live');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.alive).toBe(true);
    });
  });

  describe('GET /health/ready', () => {
    it('should return readiness status', async () => {
      const res = await request(app).get('/health/ready');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.ready).toBe(true);
    });
  });
});

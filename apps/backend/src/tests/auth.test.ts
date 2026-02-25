import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../app';

const mockAdminUser = {
  id: 'test-uuid-123',
  email: 'admin@pixplatform.com',
  password_hash: '',
  name: 'Admin Test',
  role: 'admin',
  is_active: true,
  created_at: new Date().toISOString(),
  last_login_at: null,
};

// We need to set the hash before tests run
beforeAll(async () => {
  mockAdminUser.password_hash = await bcrypt.hash('Admin@123456', 12);
});

// Mock the database
const mockQuery = jest.fn();
jest.mock('../config/database', () => ({
  getPool: () => ({
    query: mockQuery,
    connect: jest.fn().mockResolvedValue({
      query: jest.fn().mockResolvedValue({ rows: [{ now: new Date() }] }),
      release: jest.fn(),
    }),
    on: jest.fn(),
  }),
  testDatabaseConnection: jest.fn().mockResolvedValue(true),
  closeDatabasePool: jest.fn().mockResolvedValue(undefined),
}));

describe('Auth Endpoints', () => {
  beforeEach(() => {
    mockQuery.mockReset();
  });

  describe('POST /api/v1/auth/login', () => {
    it('should return token on valid login', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [mockAdminUser] }) // SELECT user
        .mockResolvedValueOnce({ rows: [] }); // UPDATE last_login

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@pixplatform.com', password: 'Admin@123456' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data).toHaveProperty('user');
      expect(res.body.data.user.email).toBe('admin@pixplatform.com');
      expect(res.body.data.user.role).toBe('admin');
      // Token should be a valid JWT string
      expect(res.body.data.token.split('.')).toHaveLength(3);
    });

    it('should return 401 on wrong password', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [mockAdminUser] });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@pixplatform.com', password: 'wrongpassword' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 401 on unknown email', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'unknown@test.com', password: 'somepassword' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should return 422 on invalid email format', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'not-an-email', password: 'somepassword' });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 422 on missing password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@pixplatform.com' });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('should return 401 for inactive user', async () => {
      const inactiveUser = { ...mockAdminUser, is_active: false };
      mockQuery.mockResolvedValueOnce({ rows: [inactiveUser] });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@pixplatform.com', password: 'Admin@123456' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should return 401 with invalid token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should return user profile with valid token', async () => {
      // First login to get a token
      mockQuery
        .mockResolvedValueOnce({ rows: [mockAdminUser] }) // SELECT for login
        .mockResolvedValueOnce({ rows: [] }); // UPDATE last_login

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@pixplatform.com', password: 'Admin@123456' });

      const token = loginRes.body.data.token;

      // Now test /me
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: mockAdminUser.id,
          email: mockAdminUser.email,
          name: mockAdminUser.name,
          role: mockAdminUser.role,
          created_at: mockAdminUser.created_at,
          last_login_at: mockAdminUser.last_login_at,
        }],
      });

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('admin@pixplatform.com');
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/v1/nonexistent');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });
});

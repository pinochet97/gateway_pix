import { MockProviderAdapter } from '../adapters/MockProviderAdapter';

// Mock logger
jest.mock('../config/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

describe('MockProviderAdapter', () => {
  let adapter: MockProviderAdapter;

  beforeEach(() => {
    adapter = new MockProviderAdapter();
  });

  describe('providerName', () => {
    it('should return "mock"', () => {
      expect(adapter.providerName).toBe('mock');
    });
  });

  describe('Charge Operations', () => {
    it('should create a charge', async () => {
      const result = await adapter.createCharge({
        idempotencyKey: 'test-key-1',
        amount: 10000,
        description: 'Test charge',
        expiresInSeconds: 3600,
      });

      expect(result).toHaveProperty('providerChargeId');
      expect(result.providerChargeId).toMatch(/^mock_chg_/);
      expect(result).toHaveProperty('qrCodeBase64');
      expect(result).toHaveProperty('qrCodeText');
      expect(result).toHaveProperty('expiresAt');
      expect(result.status).toBe('CREATED');
    });

    it('should get charge status', async () => {
      const charge = await adapter.createCharge({
        idempotencyKey: 'test-key-2',
        amount: 5000,
        description: 'Test',
        expiresInSeconds: 3600,
      });

      const status = await adapter.getChargeStatus(charge.providerChargeId);
      expect(status.providerChargeId).toBe(charge.providerChargeId);
      expect(status.status).toBe('CREATED');
    });

    it('should return FAILED for unknown charge', async () => {
      const status = await adapter.getChargeStatus('unknown-id');
      expect(status.status).toBe('FAILED');
    });

    it('should handle charge webhook', async () => {
      const charge = await adapter.createCharge({
        idempotencyKey: 'test-key-3',
        amount: 7500,
        description: 'Test',
        expiresInSeconds: 3600,
      });

      const webhook = await adapter.handleChargeWebhook({
        providerChargeId: charge.providerChargeId,
        amount: 7500,
      });

      expect(webhook.status).toBe('PAID');
      expect(webhook).toHaveProperty('paidAt');
      expect(webhook.paidAmount).toBe(7500);
    });
  });

  describe('Payout Operations', () => {
    it('should create a payout', async () => {
      const result = await adapter.createPayout({
        idempotencyKey: 'pay-key-1',
        amount: 20000,
        pixKeyType: 'cpf',
        pixKey: '12345678900',
        description: 'Test payout',
      });

      expect(result).toHaveProperty('providerPayoutId');
      expect(result.providerPayoutId).toMatch(/^mock_pay_/);
      expect(result.status).toBe('PROCESSING');
    });

    it('should get payout status', async () => {
      const payout = await adapter.createPayout({
        idempotencyKey: 'pay-key-2',
        amount: 15000,
        pixKeyType: 'email',
        pixKey: 'test@test.com',
      });

      const status = await adapter.getPayoutStatus(payout.providerPayoutId);
      expect(status.providerPayoutId).toBe(payout.providerPayoutId);
      expect(status.status).toBe('PROCESSING');
    });

    it('should return FAILED for unknown payout', async () => {
      const status = await adapter.getPayoutStatus('unknown-id');
      expect(status.status).toBe('FAILED');
    });

    it('should handle payout webhook', async () => {
      const payout = await adapter.createPayout({
        idempotencyKey: 'pay-key-3',
        amount: 30000,
        pixKeyType: 'random',
        pixKey: 'random-key-123',
      });

      const webhook = await adapter.handlePayoutWebhook({
        providerPayoutId: payout.providerPayoutId,
      });

      expect(webhook.status).toBe('SUCCESS');
      expect(webhook).toHaveProperty('completedAt');
    });
  });
});

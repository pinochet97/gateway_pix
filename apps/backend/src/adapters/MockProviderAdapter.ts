import { v4 as uuidv4 } from 'uuid';
import { logger } from '../config';
import {
  ProviderAdapter,
  CreateChargeInput,
  CreateChargeOutput,
  ChargeStatusOutput,
  ChargeWebhookPayload,
  CreatePayoutInput,
  CreatePayoutOutput,
  PayoutStatusOutput,
  PayoutWebhookPayload,
} from './ProviderAdapter';

/**
 * MockProviderAdapter - Adapter simulado para desenvolvimento e testes.
 * Simula o comportamento de um provedor Pix real sem fazer chamadas externas.
 */
export class MockProviderAdapter implements ProviderAdapter {
  readonly providerName = 'mock';

  private charges = new Map<string, { input: CreateChargeInput; status: string; createdAt: Date }>();
  private payouts = new Map<string, { input: CreatePayoutInput; status: string; createdAt: Date }>();

  async createCharge(input: CreateChargeInput): Promise<CreateChargeOutput> {
    const providerChargeId = `mock_chg_${uuidv4()}`;
    const expiresAt = new Date(Date.now() + input.expiresInSeconds * 1000).toISOString();

    this.charges.set(providerChargeId, {
      input,
      status: 'CREATED',
      createdAt: new Date(),
    });

    logger.info({ providerChargeId, amount: input.amount }, '[MockProvider] Charge created');

    return {
      providerChargeId,
      qrCodeBase64: Buffer.from(`mock-qr-${providerChargeId}`).toString('base64'),
      qrCodeText: `00020126580014br.gov.bcb.pix0136${providerChargeId}5204000053039865802BR5913Mock Provider6008Brasilia62070503***6304MOCK`,
      expiresAt,
      status: 'CREATED',
    };
  }

  async getChargeStatus(providerChargeId: string): Promise<ChargeStatusOutput> {
    const charge = this.charges.get(providerChargeId);

    if (!charge) {
      return {
        providerChargeId,
        status: 'FAILED',
      };
    }

    return {
      providerChargeId,
      status: charge.status as ChargeStatusOutput['status'],
    };
  }

  async handleChargeWebhook(payload: unknown): Promise<ChargeWebhookPayload> {
    const data = payload as Record<string, unknown>;
    const providerChargeId = data.providerChargeId as string;

    if (this.charges.has(providerChargeId)) {
      const charge = this.charges.get(providerChargeId)!;
      charge.status = 'PAID';
    }

    return {
      providerChargeId,
      status: 'PAID',
      paidAt: new Date().toISOString(),
      paidAmount: data.amount as number,
      rawPayload: data,
    };
  }

  async createPayout(input: CreatePayoutInput): Promise<CreatePayoutOutput> {
    const providerPayoutId = `mock_pay_${uuidv4()}`;

    this.payouts.set(providerPayoutId, {
      input,
      status: 'PROCESSING',
      createdAt: new Date(),
    });

    logger.info({ providerPayoutId, amount: input.amount }, '[MockProvider] Payout created');

    return {
      providerPayoutId,
      status: 'PROCESSING',
      estimatedCompletionAt: new Date(Date.now() + 60000).toISOString(),
    };
  }

  async getPayoutStatus(providerPayoutId: string): Promise<PayoutStatusOutput> {
    const payout = this.payouts.get(providerPayoutId);

    if (!payout) {
      return {
        providerPayoutId,
        status: 'FAILED',
        failureReason: 'Payout not found',
      };
    }

    return {
      providerPayoutId,
      status: payout.status as PayoutStatusOutput['status'],
    };
  }

  async handlePayoutWebhook(payload: unknown): Promise<PayoutWebhookPayload> {
    const data = payload as Record<string, unknown>;
    const providerPayoutId = data.providerPayoutId as string;

    if (this.payouts.has(providerPayoutId)) {
      const payout = this.payouts.get(providerPayoutId)!;
      payout.status = 'SUCCESS';
    }

    return {
      providerPayoutId,
      status: 'SUCCESS',
      completedAt: new Date().toISOString(),
      rawPayload: data,
    };
  }
}

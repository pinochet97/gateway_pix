import axios, { type AxiosInstance } from 'axios';
import { logger } from '../config/logger';
import type {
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
 * WooviProviderAdapter
 *
 * Integração real com a API da Woovi/OpenPix para processamento de Pix.
 * Suporta ambiente de produção e sandbox.
 *
 * Documentação: https://developers.openpix.com.br/en/api
 *
 * Endpoints:
 *   - Produção: https://api.openpix.com.br
 *   - Sandbox:  https://api.woovi-sandbox.com
 */
export class WooviProviderAdapter implements ProviderAdapter {
  readonly providerName = 'woovi';
  private client: AxiosInstance;
  private environment: 'production' | 'sandbox';

  constructor(appId: string, environment: 'production' | 'sandbox' = 'sandbox') {
    this.environment = environment;

    const baseURL =
      environment === 'production'
        ? 'https://api.openpix.com.br'
        : 'https://api.woovi-sandbox.com';

    this.client = axios.create({
      baseURL,
      headers: {
        Authorization: appId,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    // Request/Response logging
    this.client.interceptors.request.use((config) => {
      logger.info({
        provider: 'woovi',
        environment,
        method: config.method?.toUpperCase(),
        url: config.url,
      }, 'Woovi API request');
      return config;
    });

    this.client.interceptors.response.use(
      (response) => {
        logger.info({
          provider: 'woovi',
          status: response.status,
          url: response.config.url,
        }, 'Woovi API response');
        return response;
      },
      (error) => {
        logger.error({
          provider: 'woovi',
          status: error.response?.status,
          url: error.config?.url,
          data: error.response?.data,
        }, 'Woovi API error');
        throw error;
      }
    );

    logger.info({ environment, baseURL }, 'WooviProviderAdapter initialized');
  }

  // ─── Charge (Cobrança) ──────────────────────────────────────────────────────

  /**
   * Criar uma cobrança Pix via Woovi/OpenPix
   *
   * POST /api/v1/charge
   * Body: { correlationID, value, comment, customer?, expiresIn? }
   */
  async createCharge(input: CreateChargeInput): Promise<CreateChargeOutput> {
    try {
      const payload: Record<string, any> = {
        correlationID: input.idempotencyKey,
        value: input.amount,
        comment: input.description || 'Cobrança Pix',
      };

      if (input.payer) {
        payload.customer = {
          name: input.payer.name,
          taxID: input.payer.cpf || input.payer.cnpj,
        };
      }

      if (input.expiresInSeconds) {
        payload.expiresIn = input.expiresInSeconds;
      }

      const response = await this.client.post('/api/v1/charge', payload);
      const charge = response.data.charge;

      return {
        providerChargeId: charge.correlationID || charge.identifier,
        qrCodeText: charge.brCode || '',
        qrCodeBase64: charge.qrCodeImage || undefined,
        expiresAt: charge.expiresDate || new Date(Date.now() + input.expiresInSeconds * 1000).toISOString(),
        status: this.mapChargeStatus(charge.status),
      };
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, 'Failed to create charge on Woovi');
      throw new Error(`Woovi createCharge failed: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * Consultar status de uma cobrança
   *
   * GET /api/v1/charge/{correlationID}
   */
  async getChargeStatus(providerChargeId: string): Promise<ChargeStatusOutput> {
    try {
      const response = await this.client.get(`/api/v1/charge/${providerChargeId}`);
      const charge = response.data.charge;

      return {
        providerChargeId: charge.correlationID || charge.identifier,
        status: this.mapChargeStatus(charge.status) as ChargeStatusOutput['status'],
        paidAt: charge.paidAt || undefined,
        paidAmount: charge.value,
        payerInfo: charge.payer || undefined,
      };
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, 'Failed to get charge status on Woovi');
      throw new Error(`Woovi getChargeStatus failed: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * Processar webhook de cobrança da Woovi
   *
   * A Woovi envia webhooks para o endpoint configurado com:
   * { event: "OPENPIX:CHARGE_COMPLETED", charge: { ... } }
   */
  async handleChargeWebhook(payload: unknown): Promise<ChargeWebhookPayload> {
    const data = payload as any;
    const charge = data.charge || data.pix?.[0]?.charge || {};

    return {
      providerChargeId: charge.correlationID || charge.identifier || '',
      status: this.mapChargeStatus(charge.status || data.event?.includes('COMPLETED') ? 'COMPLETED' : 'ACTIVE'),
      paidAt: charge.paidAt || new Date().toISOString(),
      paidAmount: charge.value,
      rawPayload: data,
    };
  }

  // ─── Payout (Envio) ─────────────────────────────────────────────────────────

  /**
   * Criar um payout (transferência de saída) via Pix
   *
   * POST /api/v1/payment
   * Body: { value, pixKey, comment, correlationID }
   */
  async createPayout(input: CreatePayoutInput): Promise<CreatePayoutOutput> {
    try {
      const payload = {
        value: input.amount,
        pixKey: input.pixKey,
        comment: input.description || 'Payout Pix',
        correlationID: input.idempotencyKey || `payout-${Date.now()}`,
      };

      const response = await this.client.post('/api/v1/payment', payload);
      const payment = response.data.payment || response.data;

      return {
        providerPayoutId: payment.correlationID || payment.identifier || payload.correlationID,
        status: this.mapPayoutStatus(payment.status),
      };
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, 'Failed to create payout on Woovi');
      throw new Error(`Woovi createPayout failed: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * Consultar status de um payout
   *
   * GET /api/v1/payment/{correlationID}
   */
  async getPayoutStatus(providerPayoutId: string): Promise<PayoutStatusOutput> {
    try {
      const response = await this.client.get(`/api/v1/payment/${providerPayoutId}`);
      const payment = response.data.payment || response.data;

      return {
        providerPayoutId: payment.correlationID || payment.identifier,
        status: this.mapPayoutStatusFull(payment.status),
        completedAt: payment.completedAt || undefined,
        failureReason: payment.failureReason || undefined,
      };
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, 'Failed to get payout status on Woovi');
      throw new Error(`Woovi getPayoutStatus failed: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * Processar webhook de payout da Woovi
   */
  async handlePayoutWebhook(payload: unknown): Promise<PayoutWebhookPayload> {
    const data = payload as any;
    const payment = data.payment || {};

    return {
      providerPayoutId: payment.correlationID || payment.identifier || '',
      status: this.mapPayoutStatusFull(payment.status || 'PROCESSING'),
      completedAt: payment.completedAt || undefined,
      failureReason: payment.failureReason || undefined,
      rawPayload: data,
    };
  }

  // ─── Status Mapping ─────────────────────────────────────────────────────────

  private mapChargeStatus(wooviStatus: string): string {
    const statusMap: Record<string, string> = {
      ACTIVE: 'CREATED',
      COMPLETED: 'PAID',
      EXPIRED: 'EXPIRED',
      CANCELLED: 'CANCELLED',
    };
    return statusMap[wooviStatus] || 'CREATED';
  }

  private mapPayoutStatus(wooviStatus: string): string {
    const statusMap: Record<string, string> = {
      PENDING: 'REQUESTED',
      PROCESSING: 'PROCESSING',
      CONFIRMED: 'SUCCESS',
      COMPLETED: 'SUCCESS',
      FAILED: 'FAILED',
      DENIED: 'FAILED',
    };
    return statusMap[wooviStatus] || 'REQUESTED';
  }

  private mapPayoutStatusFull(wooviStatus: string): PayoutStatusOutput['status'] {
    const statusMap: Record<string, PayoutStatusOutput['status']> = {
      PENDING: 'REQUESTED',
      PROCESSING: 'PROCESSING',
      CONFIRMED: 'SUCCESS',
      COMPLETED: 'SUCCESS',
      FAILED: 'FAILED',
      DENIED: 'FAILED',
      CANCELLED: 'CANCELLED',
    };
    return statusMap[wooviStatus] || 'REQUESTED';
  }
}

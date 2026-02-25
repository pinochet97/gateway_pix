/**
 * ProviderAdapter - Interface de contrato para integração com provedores Pix.
 *
 * O core da plataforma NUNCA se comunica diretamente com o provedor.
 * Toda interação passa por este adapter, permitindo trocar de provedor
 * sem alterar a lógica de negócio.
 */

// ─── Charge (Cobrança) ──────────────────────────────────────────────────────

export interface CreateChargeInput {
  idempotencyKey: string;
  amount: number; // em centavos
  description: string;
  expiresInSeconds: number;
  externalReference?: string;
  payer?: {
    name?: string;
    cpf?: string;
    cnpj?: string;
  };
}

export interface CreateChargeOutput {
  providerChargeId: string;
  qrCodeBase64?: string;
  qrCodeText: string; // copia-e-cola
  expiresAt: string;
  status: string;
}

export interface ChargeStatusOutput {
  providerChargeId: string;
  status: 'CREATED' | 'EXPIRED' | 'CANCELLED' | 'PAID' | 'FAILED';
  paidAt?: string;
  paidAmount?: number;
  payerInfo?: Record<string, unknown>;
}

export interface ChargeWebhookPayload {
  providerChargeId: string;
  status: string;
  paidAt?: string;
  paidAmount?: number;
  rawPayload: Record<string, unknown>;
}

// ─── Payout (Envio) ─────────────────────────────────────────────────────────

export interface CreatePayoutInput {
  idempotencyKey: string;
  amount: number; // em centavos
  pixKeyType: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  pixKey: string;
  description?: string;
  externalReference?: string;
}

export interface CreatePayoutOutput {
  providerPayoutId: string;
  status: string;
  estimatedCompletionAt?: string;
}

export interface PayoutStatusOutput {
  providerPayoutId: string;
  status: 'REQUESTED' | 'VALIDATED' | 'PROCESSING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  completedAt?: string;
  receiptUrl?: string;
  failureReason?: string;
}

export interface PayoutWebhookPayload {
  providerPayoutId: string;
  status: string;
  completedAt?: string;
  receiptUrl?: string;
  failureReason?: string;
  rawPayload: Record<string, unknown>;
}

// ─── Adapter Interface ──────────────────────────────────────────────────────

export interface ProviderAdapter {
  readonly providerName: string;

  // Charge (Cobrança)
  createCharge(input: CreateChargeInput): Promise<CreateChargeOutput>;
  getChargeStatus(providerChargeId: string): Promise<ChargeStatusOutput>;
  handleChargeWebhook(payload: unknown): Promise<ChargeWebhookPayload>;

  // Payout (Envio)
  createPayout(input: CreatePayoutInput): Promise<CreatePayoutOutput>;
  getPayoutStatus(providerPayoutId: string): Promise<PayoutStatusOutput>;
  handlePayoutWebhook(payload: unknown): Promise<PayoutWebhookPayload>;
}

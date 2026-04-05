import {
  PaymentDetail,
  PreapprovalDetail,
  AuthorizedPaymentDetail,
  PreapprovalPlanDetail,
  OrderDetail,
  ClaimDetail,
  ChargebackDetail,
} from './interfaces/mercadopago.interfaces';

export class MercadoPagoClient {
  private readonly baseUrl = 'https://api.mercadopago.com';

  constructor(private readonly accessToken: string) {}

  async getPayment(paymentId: string): Promise<PaymentDetail> {
    return this.request<PaymentDetail>(`/v1/payments/${paymentId}`);
  }

  async getPreapproval(preapprovalId: string): Promise<PreapprovalDetail> {
    return this.request<PreapprovalDetail>(`/preapproval/${preapprovalId}`);
  }

  async getAuthorizedPayment(
    authorizedPaymentId: string,
  ): Promise<AuthorizedPaymentDetail> {
    return this.request<AuthorizedPaymentDetail>(
      `/authorized_payments/${authorizedPaymentId}`,
    );
  }

  async getPreapprovalPlan(planId: string): Promise<PreapprovalPlanDetail> {
    return this.request<PreapprovalPlanDetail>(`/preapproval_plan/${planId}`);
  }

  async getOrder(orderId: string): Promise<OrderDetail> {
    return this.request<OrderDetail>(`/merchant_orders/${orderId}`);
  }

  async getClaim(claimId: string): Promise<ClaimDetail> {
    return this.request<ClaimDetail>(`/post-purchase/v1/claims/${claimId}`);
  }

  async getChargeback(chargebackId: string): Promise<ChargebackDetail> {
    return this.request<ChargebackDetail>(`/v1/chargebacks/${chargebackId}`);
  }

  private async request<T>(path: string): Promise<T> {
    const url = `${this.baseUrl}${path}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `MercadoPago API error (${response.status}): ${errorBody}`,
      );
    }

    return response.json() as Promise<T>;
  }
}

export interface PaymentDetail {
  id: string;
  status: string;
  status_detail: string;
  transaction_amount: number;
  currency_id: string;
  payer: {
    email: string;
    id?: string;
    first_name?: string;
    last_name?: string;
  };
  date_created: string;
  date_approved: string | null;
  payment_method_id: string;
  installments: number;
}

export interface PreapprovalDetail {
  id: string;
  status: string;
  reason: string;
  payer_email: string;
  payer_id: number;
  auto_recurring: {
    frequency: number;
    frequency_type: string;
    transaction_amount: number;
    currency_id: string;
  };
  date_created: string;
  last_modified: string;
}

export interface AuthorizedPaymentDetail {
  id: string;
  status: string;
  transaction_amount: number;
  currency_id: string;
  reason: string;
  date_created: string;
  preapproval_id: string;
}

export interface PreapprovalPlanDetail {
  id: string;
  status: string;
  reason: string;
  auto_recurring: {
    frequency: number;
    frequency_type: string;
    transaction_amount: number;
    currency_id: string;
  };
}

export interface OrderDetail {
  id: string;
  status: string;
  total_amount: number;
  currency_id: string;
  items: Array<{
    id: string;
    title: string;
    quantity: number;
    unit_price: number;
  }>;
  date_created: string;
}

export interface ClaimDetail {
  id: string;
  status: string;
  type: string;
  amount: number;
  currency_id: string;
  date_created: string;
}

export interface ChargebackDetail {
  id: string;
  status: string;
  amount: number;
  currency_id: string;
  date_created: string;
}

export type NotificationDetail =
  | { type: 'payment'; data: PaymentDetail }
  | { type: 'subscription_preapproval'; data: PreapprovalDetail }
  | { type: 'subscription_authorized_payment'; data: AuthorizedPaymentDetail }
  | { type: 'subscription_preapproval_plan'; data: PreapprovalPlanDetail }
  | { type: 'topic_merchant_order_wh'; data: OrderDetail }
  | { type: 'topic_claims_integration_wh'; data: ClaimDetail }
  | { type: 'topic_chargebacks_wh'; data: ChargebackDetail }
  | { type: string; data: Record<string, any> };

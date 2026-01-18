export interface CreditCharge {
  id: string;
  user_id: string;
  category: string;
  icon: string;
  total_amount: number;
  installments_count: number;
  monthly_amount: number;
  start_date: string; // ISO date string
  created_at: string;
  updated_at: string;
}

export interface CreditInstallment {
  id: string;
  credit_charge_id: string;
  amount: number;
  date: string; // ISO date string
  created_at: string;
}

export interface CreditRefund {
  id: string;
  user_id: string;
  category: string;
  icon: string;
  amount: number;
  date: string; // ISO date string
  created_at: string;
}

export interface CreateCreditChargeInput {
  category: string;
  icon: string;
  total_amount: number;
  installments_count: number;
  monthly_amount: number;
  start_date: string;
}

export interface UpdateCreditChargeInput {
  category?: string;
  icon?: string;
  total_amount?: number;
  installments_count?: number;
  monthly_amount?: number;
  start_date?: string;
}

export interface CreateInstallmentInput {
  amount: number;
  date: string;
}

export interface CreateCreditRefundInput {
  category: string;
  icon: string;
  amount: number;
  date?: string;
}

export interface UpdateCreditRefundInput {
  category?: string;
  icon?: string;
  amount?: number;
  date?: string;
}

export interface CreditBalance {
  current_month_balance: number;
  future_balance: number;
  remaining_payments: number;
}


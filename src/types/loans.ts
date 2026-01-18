export interface PaymentRow {
  month: number;
  payment: number;
  interest: number;
  principalPaid: number;
  balance: number;
}

export interface Loan {
  id: string;
  user_id: string;
  name: string;
  principal: number;
  annual_interest_rate: number;
  months: number;
  start_date: string; // ISO date string
  schedule: PaymentRow[] | null; // JSON array of PaymentRow
  created_at: string;
  updated_at: string;
}

export interface LoanPayment {
  id: string;
  loan_id: string;
  amount: number;
  date: string; // ISO date string
  balance_after: number;
  created_at: string;
}

export interface CreateLoanInput {
  name: string;
  principal: number;
  annual_interest_rate: number;
  months: number;
  start_date: string;
}

export interface UpdateLoanInput {
  name?: string;
  principal?: number;
  annual_interest_rate?: number;
  months?: number;
  start_date?: string;
}

export interface CreatePaymentInput {
  amount: number;
  date?: string; // ISO date string
}


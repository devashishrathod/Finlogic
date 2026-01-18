export type TransactionType = 'income' | 'expense' | 'fixed';
export type PaymentMethod = 'cash' | 'direct' | 'credit' | 'standing_order' | 'check';

export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  description: string | null;
  type: TransactionType;
  category: string | null;
  emoji: string | null;
  date: string; // ISO date string
  payment_method: PaymentMethod | null;
  created_at: string;
}

export interface CreateTransactionInput {
  amount: number;
  description?: string;
  type: TransactionType;
  category?: string;
  emoji?: string;
  date?: string; // ISO date string, defaults to today
  payment_method?: PaymentMethod;
}

export interface UpdateTransactionInput {
  amount?: number;
  description?: string;
  type?: TransactionType;
  category?: string;
  emoji?: string;
  date?: string;
  payment_method?: PaymentMethod;
}

export interface TransactionFilters {
  startDate?: string;
  endDate?: string;
  type?: TransactionType;
  category?: string;
  payment_method?: PaymentMethod;
}

export interface TransactionPagination {
  page?: number;
  limit?: number;
}


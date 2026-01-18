export type GoalType = 'monthly' | 'dated' | 'savings';
export type GoalCategory = 'goal' | 'saving';
export type SavingType = 'dated' | 'monthly';

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  type: GoalType;
  goal_category: GoalCategory;
  saving_type: SavingType | null;
  icon: string | null;
  target_amount: number;
  current_amount: number;
  target_date: string | null; // ISO date string
  created_at: string;
  updated_at: string;
  reminder_enabled: boolean;
  interest_rate: number;
  interest_rate_monthly: number;
  last_interest_applied_date: string | null;
  initial_amount: number | null;
  start_date: string | null;
  end_date: string | null;
}

export interface GoalDeposit {
  id: string;
  goal_id: string;
  amount: number;
  date: string; // ISO date string
  created_at: string;
}

export interface CreateGoalInput {
  name: string;
  type: GoalType;
  goal_category: GoalCategory;
  saving_type?: SavingType;
  icon?: string;
  target_amount: number;
  target_date?: string;
  interest_rate_monthly?: number;
  initial_amount?: number;
  start_date?: string;
  end_date?: string;
}

export interface UpdateGoalInput {
  name?: string;
  type?: GoalType;
  goal_category?: GoalCategory;
  saving_type?: SavingType;
  icon?: string;
  target_amount?: number;
  target_date?: string;
  reminder_enabled?: boolean;
  interest_rate?: number;
  interest_rate_monthly?: number;
  initial_amount?: number;
  start_date?: string;
  end_date?: string;
}

export interface CreateDepositInput {
  amount: number;
  date?: string; // ISO date string
}


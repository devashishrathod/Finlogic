import { Request, Response } from 'express';
import { supabase } from '../config/supabase';
import { AppError, asyncHandler } from '../utils/errors';
import type {
  CreateGoalInput,
  UpdateGoalInput,
  CreateDepositInput,
} from '../types/goals';

/**
 * Get all goals for the authenticated user
 * GET /api/goals
 */
export const getGoals = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(`Failed to fetch goals: ${error.message}`, 500);
  }

  res.json({
    success: true,
    data: data || [],
  });
});

/**
 * Get a single goal by ID with deposits
 * GET /api/goals/:id
 */
export const getGoalById = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Get goal
  const { data: goal, error: goalError } = await supabase
    .from('goals')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (goalError || !goal) {
    throw new AppError('Goal not found', 404);
  }

  // Get deposits for this goal
  const { data: deposits, error: depositsError } = await supabase
    .from('goal_deposits')
    .select('*')
    .eq('goal_id', id)
    .order('date', { ascending: false });

  if (depositsError) {
    throw new AppError(`Failed to fetch deposits: ${depositsError.message}`, 500);
  }

  res.json({
    success: true,
    data: {
      ...goal,
      deposits: deposits || [],
    },
  });
});

/**
 * Create a new goal
 * POST /api/goals
 */
export const createGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const input: CreateGoalInput = req.body;

  // Validation
  if (!input.name || !input.name.trim()) {
    throw new AppError('Goal name is required', 400);
  }
  if (!input.type) {
    throw new AppError('Goal type is required', 400);
  }
  if (!['monthly', 'dated', 'savings'].includes(input.type)) {
    throw new AppError('Invalid goal type', 400);
  }
  if (!input.goal_category) {
    throw new AppError('Goal category is required', 400);
  }
  if (!['goal', 'saving'].includes(input.goal_category)) {
    throw new AppError('Invalid goal category', 400);
  }
  if (!input.target_amount || input.target_amount <= 0) {
    throw new AppError('Target amount must be greater than 0', 400);
  }

  // Prepare data
  const goalData = {
    user_id: userId,
    name: input.name.trim(),
    type: input.type,
    goal_category: input.goal_category,
    saving_type: input.saving_type || null,
    icon: input.icon || null,
    target_amount: input.target_amount,
    current_amount: input.initial_amount || 0,
    target_date: input.target_date || null,
    interest_rate_monthly: input.interest_rate_monthly || 0,
    initial_amount: input.initial_amount || 0,
    start_date: input.start_date || new Date().toISOString().split('T')[0],
    end_date: input.end_date || null,
  };

  const { data, error } = await supabase
    .from('goals')
    .insert(goalData)
    .select()
    .single();

  if (error) {
    throw new AppError(`Failed to create goal: ${error.message}`, 500);
  }

  res.status(201).json({
    success: true,
    data,
    message: 'Goal created successfully',
  });
});

/**
 * Update a goal
 * PUT /api/goals/:id
 */
export const updateGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const input: UpdateGoalInput = req.body;

  // Check if goal exists and belongs to user
  const { data: existing, error: fetchError } = await supabase
    .from('goals')
    .select('id')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existing) {
    throw new AppError('Goal not found', 404);
  }

  // Prepare update data
  const updateData: any = {};
  if (input.name !== undefined) updateData.name = input.name.trim();
  if (input.type !== undefined) updateData.type = input.type;
  if (input.goal_category !== undefined) updateData.goal_category = input.goal_category;
  if (input.saving_type !== undefined) updateData.saving_type = input.saving_type;
  if (input.icon !== undefined) updateData.icon = input.icon;
  if (input.target_amount !== undefined) updateData.target_amount = input.target_amount;
  if (input.target_date !== undefined) updateData.target_date = input.target_date;
  if (input.reminder_enabled !== undefined) updateData.reminder_enabled = input.reminder_enabled;
  if (input.interest_rate !== undefined) updateData.interest_rate = input.interest_rate;
  if (input.interest_rate_monthly !== undefined) updateData.interest_rate_monthly = input.interest_rate_monthly;
  if (input.initial_amount !== undefined) updateData.initial_amount = input.initial_amount;
  if (input.start_date !== undefined) updateData.start_date = input.start_date;
  if (input.end_date !== undefined) updateData.end_date = input.end_date;

  const { data, error } = await supabase
    .from('goals')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    throw new AppError(`Failed to update goal: ${error.message}`, 500);
  }

  res.json({
    success: true,
    data,
    message: 'Goal updated successfully',
  });
});

/**
 * Delete a goal
 * DELETE /api/goals/:id
 */
export const deleteGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Check if goal exists and belongs to user
  const { data: existing, error: fetchError } = await supabase
    .from('goals')
    .select('id')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existing) {
    throw new AppError('Goal not found', 404);
  }

  const { error } = await supabase
    .from('goals')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) {
    throw new AppError(`Failed to delete goal: ${error.message}`, 500);
  }

  res.json({
    success: true,
    message: 'Goal deleted successfully',
  });
});

/**
 * Add a deposit to a goal
 * POST /api/goals/:id/deposits
 */
export const addDeposit = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const input: CreateDepositInput = req.body;

  // Validation
  if (!input.amount || input.amount <= 0) {
    throw new AppError('Amount must be greater than 0', 400);
  }

  // Check if goal exists and belongs to user
  const { data: goal, error: goalError } = await supabase
    .from('goals')
    .select('id, current_amount')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (goalError || !goal) {
    throw new AppError('Goal not found', 404);
  }

  // Create deposit
  const depositDate = input.date || new Date().toISOString().split('T')[0];
  const { data: deposit, error: depositError } = await supabase
    .from('goal_deposits')
    .insert({
      goal_id: id,
      amount: input.amount,
      date: depositDate,
    })
    .select()
    .single();

  if (depositError) {
    throw new AppError(`Failed to create deposit: ${depositError.message}`, 500);
  }

  // Update goal's current_amount
  const newCurrentAmount = (parseFloat(goal.current_amount.toString()) || 0) + input.amount;
  const { error: updateError } = await supabase
    .from('goals')
    .update({ current_amount: newCurrentAmount })
    .eq('id', id);

  if (updateError) {
    throw new AppError(`Failed to update goal amount: ${updateError.message}`, 500);
  }

  res.status(201).json({
    success: true,
    data: deposit,
    message: 'Deposit added successfully',
  });
});

/**
 * Delete a deposit
 * DELETE /api/goals/:goalId/deposits/:depositId
 */
export const deleteDeposit = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { goalId, depositId } = req.params;

  // Check if goal exists and belongs to user
  const { data: goal, error: goalError } = await supabase
    .from('goals')
    .select('id, current_amount')
    .eq('id', goalId)
    .eq('user_id', userId)
    .single();

  if (goalError || !goal) {
    throw new AppError('Goal not found', 404);
  }

  // Get deposit to get its amount
  const { data: deposit, error: depositFetchError } = await supabase
    .from('goal_deposits')
    .select('amount')
    .eq('id', depositId)
    .eq('goal_id', goalId)
    .single();

  if (depositFetchError || !deposit) {
    throw new AppError('Deposit not found', 404);
  }

  // Delete deposit
  const { error: deleteError } = await supabase
    .from('goal_deposits')
    .delete()
    .eq('id', depositId)
    .eq('goal_id', goalId);

  if (deleteError) {
    throw new AppError(`Failed to delete deposit: ${deleteError.message}`, 500);
  }

  // Update goal's current_amount
  const depositAmount = parseFloat(deposit.amount.toString());
  const newCurrentAmount = Math.max(0, (parseFloat(goal.current_amount.toString()) || 0) - depositAmount);
  const { error: updateError } = await supabase
    .from('goals')
    .update({ current_amount: newCurrentAmount })
    .eq('id', goalId);

  if (updateError) {
    throw new AppError(`Failed to update goal amount: ${updateError.message}`, 500);
  }

  res.json({
    success: true,
    message: 'Deposit deleted successfully',
  });
});

/**
 * Calculate and apply monthly interest to a goal
 * POST /api/goals/:id/apply-interest
 */
export const applyInterest = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Get goal
  const { data: goal, error: goalError } = await supabase
    .from('goals')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (goalError || !goal) {
    throw new AppError('Goal not found', 404);
  }

  const currentAmount = parseFloat(goal.current_amount.toString());
  const monthlyRate = parseFloat(goal.interest_rate_monthly.toString()) / 100;

  if (monthlyRate <= 0) {
    throw new AppError('Interest rate must be greater than 0', 400);
  }

  // Calculate interest
  const interestAmount = currentAmount * monthlyRate;
  const newCurrentAmount = currentAmount + interestAmount;
  const today = new Date().toISOString().split('T')[0];

  // Update goal
  const { data: updatedGoal, error: updateError } = await supabase
    .from('goals')
    .update({
      current_amount: newCurrentAmount,
      last_interest_applied_date: today,
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError) {
    throw new AppError(`Failed to apply interest: ${updateError.message}`, 500);
  }

  res.json({
    success: true,
    data: {
      goal: updatedGoal,
      interest_applied: interestAmount,
      new_amount: newCurrentAmount,
    },
    message: 'Interest applied successfully',
  });
});


import { Request, Response } from 'express';
import { supabase } from '../config/supabase';
import { AppError, asyncHandler } from '../utils/errors';
import type {
  CreateCreditChargeInput,
  UpdateCreditChargeInput,
  CreateInstallmentInput,
  CreateCreditRefundInput,
  UpdateCreditRefundInput,
  CreditBalance,
} from '../types/credit';

/**
 * Get all credit charges for the authenticated user
 * GET /api/credit/charges
 */
export const getCreditCharges = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const { data, error } = await supabase
    .from('credit_charges')
    .select('*')
    .eq('user_id', userId)
    .order('start_date', { ascending: false });

  if (error) {
    throw new AppError(`Failed to fetch credit charges: ${error.message}`, 500);
  }

  // Get installments for each charge
  const chargesWithInstallments = await Promise.all(
    (data || []).map(async (charge) => {
      const { data: installments } = await supabase
        .from('credit_installments')
        .select('*')
        .eq('credit_charge_id', charge.id)
        .order('date', { ascending: true });

      return {
        ...charge,
        installments: installments || [],
      };
    })
  );

  res.json({
    success: true,
    data: chargesWithInstallments,
  });
});

/**
 * Get a single credit charge by ID with installments
 * GET /api/credit/charges/:id
 */
export const getCreditChargeById = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Get charge
  const { data: charge, error: chargeError } = await supabase
    .from('credit_charges')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (chargeError || !charge) {
    throw new AppError('Credit charge not found', 404);
  }

  // Get installments
  const { data: installments, error: installmentsError } = await supabase
    .from('credit_installments')
    .select('*')
    .eq('credit_charge_id', id)
    .order('date', { ascending: true });

  if (installmentsError) {
    throw new AppError(`Failed to fetch installments: ${installmentsError.message}`, 500);
  }

  res.json({
    success: true,
    data: {
      ...charge,
      installments: installments || [],
    },
  });
});

/**
 * Create a new credit charge
 * POST /api/credit/charges
 */
export const createCreditCharge = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const input: CreateCreditChargeInput = req.body;

  // Validation
  if (!input.category || !input.category.trim()) {
    throw new AppError('Category is required', 400);
  }
  if (!input.icon || !input.icon.trim()) {
    throw new AppError('Icon is required', 400);
  }
  if (!input.total_amount || input.total_amount <= 0) {
    throw new AppError('Total amount must be greater than 0', 400);
  }
  if (!input.installments_count || input.installments_count <= 0) {
    throw new AppError('Installments count must be greater than 0', 400);
  }
  if (!input.monthly_amount || input.monthly_amount <= 0) {
    throw new AppError('Monthly amount must be greater than 0', 400);
  }
  if (!input.start_date) {
    throw new AppError('Start date is required', 400);
  }

  // Prepare data
  const chargeData = {
    user_id: userId,
    category: input.category.trim(),
    icon: input.icon.trim(),
    total_amount: input.total_amount,
    installments_count: input.installments_count,
    monthly_amount: input.monthly_amount,
    start_date: input.start_date,
  };

  const { data, error } = await supabase
    .from('credit_charges')
    .insert(chargeData)
    .select()
    .single();

  if (error) {
    throw new AppError(`Failed to create credit charge: ${error.message}`, 500);
  }

  res.status(201).json({
    success: true,
    data,
    message: 'Credit charge created successfully',
  });
});

/**
 * Update a credit charge
 * PUT /api/credit/charges/:id
 */
export const updateCreditCharge = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const input: UpdateCreditChargeInput = req.body;

  // Check if charge exists and belongs to user
  const { data: existing, error: fetchError } = await supabase
    .from('credit_charges')
    .select('id')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existing) {
    throw new AppError('Credit charge not found', 404);
  }

  // Prepare update data
  const updateData: any = {};
  if (input.category !== undefined) updateData.category = input.category.trim();
  if (input.icon !== undefined) updateData.icon = input.icon.trim();
  if (input.total_amount !== undefined) updateData.total_amount = input.total_amount;
  if (input.installments_count !== undefined) updateData.installments_count = input.installments_count;
  if (input.monthly_amount !== undefined) updateData.monthly_amount = input.monthly_amount;
  if (input.start_date !== undefined) updateData.start_date = input.start_date;

  const { data, error } = await supabase
    .from('credit_charges')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    throw new AppError(`Failed to update credit charge: ${error.message}`, 500);
  }

  res.json({
    success: true,
    data,
    message: 'Credit charge updated successfully',
  });
});

/**
 * Delete a credit charge
 * DELETE /api/credit/charges/:id
 */
export const deleteCreditCharge = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Check if charge exists and belongs to user
  const { data: existing, error: fetchError } = await supabase
    .from('credit_charges')
    .select('id')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existing) {
    throw new AppError('Credit charge not found', 404);
  }

  const { error } = await supabase
    .from('credit_charges')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) {
    throw new AppError(`Failed to delete credit charge: ${error.message}`, 500);
  }

  res.json({
    success: true,
    message: 'Credit charge deleted successfully',
  });
});

/**
 * Add an installment to a credit charge
 * POST /api/credit/charges/:id/installments
 */
export const addInstallment = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const input: CreateInstallmentInput = req.body;

  // Validation
  if (!input.amount || input.amount <= 0) {
    throw new AppError('Amount must be greater than 0', 400);
  }
  if (!input.date) {
    throw new AppError('Date is required', 400);
  }

  // Check if charge exists and belongs to user
  const { data: charge, error: chargeError } = await supabase
    .from('credit_charges')
    .select('id')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (chargeError || !charge) {
    throw new AppError('Credit charge not found', 404);
  }

  // Create installment
  const { data: installment, error: installmentError } = await supabase
    .from('credit_installments')
    .insert({
      credit_charge_id: id,
      amount: input.amount,
      date: input.date,
    })
    .select()
    .single();

  if (installmentError) {
    throw new AppError(`Failed to create installment: ${installmentError.message}`, 500);
  }

  res.status(201).json({
    success: true,
    data: installment,
    message: 'Installment added successfully',
  });
});

/**
 * Delete an installment
 * DELETE /api/credit/charges/:chargeId/installments/:installmentId
 */
export const deleteInstallment = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { chargeId, installmentId } = req.params;

  // Check if charge exists and belongs to user
  const { data: charge, error: chargeError } = await supabase
    .from('credit_charges')
    .select('id')
    .eq('id', chargeId)
    .eq('user_id', userId)
    .single();

  if (chargeError || !charge) {
    throw new AppError('Credit charge not found', 404);
  }

  // Check if installment exists
  const { data: installment, error: installmentFetchError } = await supabase
    .from('credit_installments')
    .select('id')
    .eq('id', installmentId)
    .eq('credit_charge_id', chargeId)
    .single();

  if (installmentFetchError || !installment) {
    throw new AppError('Installment not found', 404);
  }

  // Delete installment
  const { error: deleteError } = await supabase
    .from('credit_installments')
    .delete()
    .eq('id', installmentId)
    .eq('credit_charge_id', chargeId);

  if (deleteError) {
    throw new AppError(`Failed to delete installment: ${deleteError.message}`, 500);
  }

  res.json({
    success: true,
    message: 'Installment deleted successfully',
  });
});

/**
 * Get all credit refunds for the authenticated user
 * GET /api/credit/refunds
 */
export const getCreditRefunds = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const { data, error } = await supabase
    .from('credit_refunds')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false });

  if (error) {
    throw new AppError(`Failed to fetch credit refunds: ${error.message}`, 500);
  }

  res.json({
    success: true,
    data: data || [],
  });
});

/**
 * Get a single credit refund by ID
 * GET /api/credit/refunds/:id
 */
export const getCreditRefundById = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const { data, error } = await supabase
    .from('credit_refunds')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    throw new AppError('Credit refund not found', 404);
  }

  res.json({
    success: true,
    data,
  });
});

/**
 * Create a new credit refund
 * POST /api/credit/refunds
 */
export const createCreditRefund = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const input: CreateCreditRefundInput = req.body;

  // Validation
  if (!input.category || !input.category.trim()) {
    throw new AppError('Category is required', 400);
  }
  if (!input.icon || !input.icon.trim()) {
    throw new AppError('Icon is required', 400);
  }
  if (!input.amount || input.amount <= 0) {
    throw new AppError('Amount must be greater than 0', 400);
  }

  // Prepare data
  const refundData = {
    user_id: userId,
    category: input.category.trim(),
    icon: input.icon.trim(),
    amount: input.amount,
    date: input.date || new Date().toISOString().split('T')[0],
  };

  const { data, error } = await supabase
    .from('credit_refunds')
    .insert(refundData)
    .select()
    .single();

  if (error) {
    throw new AppError(`Failed to create credit refund: ${error.message}`, 500);
  }

  res.status(201).json({
    success: true,
    data,
    message: 'Credit refund created successfully',
  });
});

/**
 * Update a credit refund
 * PUT /api/credit/refunds/:id
 */
export const updateCreditRefund = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const input: UpdateCreditRefundInput = req.body;

  // Check if refund exists and belongs to user
  const { data: existing, error: fetchError } = await supabase
    .from('credit_refunds')
    .select('id')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existing) {
    throw new AppError('Credit refund not found', 404);
  }

  // Prepare update data
  const updateData: any = {};
  if (input.category !== undefined) updateData.category = input.category.trim();
  if (input.icon !== undefined) updateData.icon = input.icon.trim();
  if (input.amount !== undefined) updateData.amount = input.amount;
  if (input.date !== undefined) updateData.date = input.date;

  const { data, error } = await supabase
    .from('credit_refunds')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    throw new AppError(`Failed to update credit refund: ${error.message}`, 500);
  }

  res.json({
    success: true,
    data,
    message: 'Credit refund updated successfully',
  });
});

/**
 * Delete a credit refund
 * DELETE /api/credit/refunds/:id
 */
export const deleteCreditRefund = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Check if refund exists and belongs to user
  const { data: existing, error: fetchError } = await supabase
    .from('credit_refunds')
    .select('id')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existing) {
    throw new AppError('Credit refund not found', 404);
  }

  const { error } = await supabase
    .from('credit_refunds')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) {
    throw new AppError(`Failed to delete credit refund: ${error.message}`, 500);
  }

  res.json({
    success: true,
    message: 'Credit refund deleted successfully',
  });
});

/**
 * Calculate credit balances
 * GET /api/credit/balance
 */
export const calculateCreditBalance = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  // Get all charges
  const { data: charges, error: chargesError } = await supabase
    .from('credit_charges')
    .select('*')
    .eq('user_id', userId);

  if (chargesError) {
    throw new AppError(`Failed to fetch charges: ${chargesError.message}`, 500);
  }

  // Get all refunds
  const { data: refunds, error: refundsError } = await supabase
    .from('credit_refunds')
    .select('*')
    .eq('user_id', userId);

  if (refundsError) {
    throw new AppError(`Failed to fetch refunds: ${refundsError.message}`, 500);
  }

  // Calculate balances
  let currentMonthBalance = 0;
  let futureBalance = 0;
  let remainingPayments = 0;

  // Calculate from charges
  for (const charge of charges || []) {
    const startDate = new Date(charge.start_date);
    const chargeMonth = startDate.getMonth();
    const chargeYear = startDate.getFullYear();

    // Calculate how many months have passed
    const monthsPassed =
      (currentYear - chargeYear) * 12 + (currentMonth - chargeMonth);

    if (monthsPassed >= 0 && monthsPassed < charge.installments_count) {
      // This charge is still active
      const monthlyAmount = parseFloat(charge.monthly_amount.toString());
      currentMonthBalance += monthlyAmount;
      futureBalance += monthlyAmount * (charge.installments_count - monthsPassed);
      remainingPayments += charge.installments_count - monthsPassed;
    }
  }

  // Subtract refunds for current month
  for (const refund of refunds || []) {
    const refundDate = new Date(refund.date);
    const refundMonth = refundDate.getMonth();
    const refundYear = refundDate.getFullYear();

    if (refundMonth === currentMonth && refundYear === currentYear) {
      currentMonthBalance -= parseFloat(refund.amount.toString());
    }
  }

  const balance: CreditBalance = {
    current_month_balance: Math.max(0, currentMonthBalance),
    future_balance: Math.max(0, futureBalance),
    remaining_payments: remainingPayments,
  };

  res.json({
    success: true,
    data: balance,
  });
});


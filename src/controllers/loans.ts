import { Request, Response } from 'express';
import { supabase } from '../config/supabase';
import { AppError, asyncHandler } from '../utils/errors';
import type {
  CreateLoanInput,
  UpdateLoanInput,
  CreatePaymentInput,
  PaymentRow,
} from '../types/loans';

/**
 * Calculate amortization schedule
 */
function calculateSchedule(
  principal: number,
  annualInterestRate: number,
  months: number
): PaymentRow[] {
  const schedule: PaymentRow[] = [];
  const monthlyRate = annualInterestRate / 100 / 12;

  let monthlyPayment = 0;
  if (monthlyRate > 0) {
    monthlyPayment =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
      (Math.pow(1 + monthlyRate, months) - 1);
  } else {
    monthlyPayment = principal / months;
  }

  let balance = principal;

  for (let month = 1; month <= months; month++) {
    const interest = balance * monthlyRate;
    const principalPaid = monthlyPayment - interest;
    balance = balance - principalPaid;

    schedule.push({
      month,
      payment: Math.round(monthlyPayment * 100) / 100,
      interest: Math.round(interest * 100) / 100,
      principalPaid: Math.round(principalPaid * 100) / 100,
      balance: Math.max(0, Math.round(balance * 100) / 100),
    });
  }

  return schedule;
}

/**
 * Get all loans for the authenticated user
 * GET /api/loans
 */
export const getLoans = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const { data, error } = await supabase
    .from('loans')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(`Failed to fetch loans: ${error.message}`, 500);
  }

  // Parse schedule JSON if it exists
  const loans = (data || []).map((loan) => ({
    ...loan,
    schedule: loan.schedule ? (typeof loan.schedule === 'string' ? JSON.parse(loan.schedule) : loan.schedule) : null,
  }));

  res.json({
    success: true,
    data: loans,
  });
});

/**
 * Get a single loan by ID with payments
 * GET /api/loans/:id
 */
export const getLoanById = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Get loan
  const { data: loan, error: loanError } = await supabase
    .from('loans')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (loanError || !loan) {
    throw new AppError('Loan not found', 404);
  }

  // Get payments for this loan
  const { data: payments, error: paymentsError } = await supabase
    .from('loan_payments')
    .select('*')
    .eq('loan_id', id)
    .order('date', { ascending: false });

  if (paymentsError) {
    throw new AppError(`Failed to fetch payments: ${paymentsError.message}`, 500);
  }

  // Parse schedule JSON if it exists
  const schedule = loan.schedule ? (typeof loan.schedule === 'string' ? JSON.parse(loan.schedule) : loan.schedule) : null;

  res.json({
    success: true,
    data: {
      ...loan,
      schedule,
      payments: payments || [],
    },
  });
});

/**
 * Create a new loan with calculated schedule
 * POST /api/loans
 */
export const createLoan = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const input: CreateLoanInput = req.body;

  // Validation
  if (!input.name || !input.name.trim()) {
    throw new AppError('Loan name is required', 400);
  }
  if (!input.principal || input.principal <= 0) {
    throw new AppError('Principal must be greater than 0', 400);
  }
  if (input.annual_interest_rate < 0) {
    throw new AppError('Interest rate cannot be negative', 400);
  }
  if (!input.months || input.months <= 0) {
    throw new AppError('Number of months must be greater than 0', 400);
  }
  if (!input.start_date) {
    throw new AppError('Start date is required', 400);
  }

  // Calculate schedule
  const schedule = calculateSchedule(
    input.principal,
    input.annual_interest_rate,
    input.months
  );

  // Prepare data
  const loanData = {
    user_id: userId,
    name: input.name.trim(),
    principal: input.principal,
    annual_interest_rate: input.annual_interest_rate,
    months: input.months,
    start_date: input.start_date,
    schedule: schedule, // Will be stored as JSONB
  };

  const { data, error } = await supabase
    .from('loans')
    .insert(loanData)
    .select()
    .single();

  if (error) {
    throw new AppError(`Failed to create loan: ${error.message}`, 500);
  }

  // Parse schedule for response
  const scheduleParsed = data.schedule ? (typeof data.schedule === 'string' ? JSON.parse(data.schedule) : data.schedule) : null;

  res.status(201).json({
    success: true,
    data: {
      ...data,
      schedule: scheduleParsed,
    },
    message: 'Loan created successfully',
  });
});

/**
 * Update a loan (recalculates schedule if principal/rate/months changed)
 * PUT /api/loans/:id
 */
export const updateLoan = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const input: UpdateLoanInput = req.body;

  // Check if loan exists and belongs to user
  const { data: existing, error: fetchError } = await supabase
    .from('loans')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existing) {
    throw new AppError('Loan not found', 404);
  }

  // Prepare update data
  const updateData: any = {};
  if (input.name !== undefined) updateData.name = input.name.trim();
  if (input.principal !== undefined) updateData.principal = input.principal;
  if (input.annual_interest_rate !== undefined) updateData.annual_interest_rate = input.annual_interest_rate;
  if (input.months !== undefined) updateData.months = input.months;
  if (input.start_date !== undefined) updateData.start_date = input.start_date;

  // Recalculate schedule if principal, rate, or months changed
  const needsRecalculation =
    input.principal !== undefined ||
    input.annual_interest_rate !== undefined ||
    input.months !== undefined;

  if (needsRecalculation) {
    const principal = input.principal !== undefined ? input.principal : existing.principal;
    const rate = input.annual_interest_rate !== undefined ? input.annual_interest_rate : existing.annual_interest_rate;
    const months = input.months !== undefined ? input.months : existing.months;

    const schedule = calculateSchedule(principal, rate, months);
    updateData.schedule = schedule;
  }

  const { data, error } = await supabase
    .from('loans')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    throw new AppError(`Failed to update loan: ${error.message}`, 500);
  }

  // Parse schedule for response
  const scheduleParsed = data.schedule ? (typeof data.schedule === 'string' ? JSON.parse(data.schedule) : data.schedule) : null;

  res.json({
    success: true,
    data: {
      ...data,
      schedule: scheduleParsed,
    },
    message: 'Loan updated successfully',
  });
});

/**
 * Delete a loan
 * DELETE /api/loans/:id
 */
export const deleteLoan = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Check if loan exists and belongs to user
  const { data: existing, error: fetchError } = await supabase
    .from('loans')
    .select('id')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existing) {
    throw new AppError('Loan not found', 404);
  }

  const { error } = await supabase
    .from('loans')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) {
    throw new AppError(`Failed to delete loan: ${error.message}`, 500);
  }

  res.json({
    success: true,
    message: 'Loan deleted successfully',
  });
});

/**
 * Add a manual payment to a loan
 * POST /api/loans/:id/payments
 */
export const addPayment = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const input: CreatePaymentInput = req.body;

  // Validation
  if (!input.amount || input.amount <= 0) {
    throw new AppError('Amount must be greater than 0', 400);
  }

  // Get loan
  const { data: loan, error: loanError } = await supabase
    .from('loans')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (loanError || !loan) {
    throw new AppError('Loan not found', 404);
  }

  // Get current balance (from last payment or from schedule)
  let currentBalance = loan.principal;
  
  // Get last payment if exists
  const { data: lastPayment } = await supabase
    .from('loan_payments')
    .select('balance_after')
    .eq('loan_id', id)
    .order('date', { ascending: false })
    .limit(1)
    .single();

  if (lastPayment) {
    currentBalance = parseFloat(lastPayment.balance_after.toString());
  }

  // Calculate new balance
  const balanceAfter = Math.max(0, currentBalance - input.amount);
  const paymentDate = input.date || new Date().toISOString().split('T')[0];

  // Create payment
  const { data: payment, error: paymentError } = await supabase
    .from('loan_payments')
    .insert({
      loan_id: id,
      amount: input.amount,
      date: paymentDate,
      balance_after: balanceAfter,
    })
    .select()
    .single();

  if (paymentError) {
    throw new AppError(`Failed to create payment: ${paymentError.message}`, 500);
  }

  res.status(201).json({
    success: true,
    data: payment,
    message: 'Payment added successfully',
  });
});

/**
 * Delete a payment
 * DELETE /api/loans/:loanId/payments/:paymentId
 */
export const deletePayment = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { loanId, paymentId } = req.params;

  // Check if loan exists and belongs to user
  const { data: loan, error: loanError } = await supabase
    .from('loans')
    .select('id')
    .eq('id', loanId)
    .eq('user_id', userId)
    .single();

  if (loanError || !loan) {
    throw new AppError('Loan not found', 404);
  }

  // Check if payment exists
  const { data: payment, error: paymentFetchError } = await supabase
    .from('loan_payments')
    .select('id')
    .eq('id', paymentId)
    .eq('loan_id', loanId)
    .single();

  if (paymentFetchError || !payment) {
    throw new AppError('Payment not found', 404);
  }

  // Delete payment
  const { error: deleteError } = await supabase
    .from('loan_payments')
    .delete()
    .eq('id', paymentId)
    .eq('loan_id', loanId);

  if (deleteError) {
    throw new AppError(`Failed to delete payment: ${deleteError.message}`, 500);
  }

  res.json({
    success: true,
    message: 'Payment deleted successfully',
  });
});

/**
 * Calculate schedule for a loan (without saving)
 * POST /api/loans/calculate-schedule
 */
export const calculateScheduleEndpoint = asyncHandler(
  async (req: Request, res: Response) => {
    const { principal, annual_interest_rate, months } = req.body;

    // Validation
    if (!principal || principal <= 0) {
      throw new AppError('Principal must be greater than 0', 400);
    }
    if (annual_interest_rate < 0) {
      throw new AppError('Interest rate cannot be negative', 400);
    }
    if (!months || months <= 0) {
      throw new AppError('Number of months must be greater than 0', 400);
    }

    const schedule = calculateSchedule(principal, annual_interest_rate, months);

    res.json({
      success: true,
      data: schedule,
    });
  }
);


import { Request, Response } from 'express';
import { supabase } from '../config/supabase';
import { AppError, asyncHandler } from '../utils/errors';
import type {
  CreateTransactionInput,
  UpdateTransactionInput,
  TransactionFilters,
  TransactionPagination,
} from '../types/transactions';

/**
 * Get all transactions for the authenticated user
 * GET /api/transactions
 */
export const getTransactions = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const filters = req.query as unknown as TransactionFilters;
    const pagination = {
      page: parseInt(req.query.page as string) || 0,
      limit: parseInt(req.query.limit as string) || 50,
    } as TransactionPagination;

    let query = supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    // Apply filters
    if (filters.startDate) {
      query = query.gte('date', filters.startDate);
    }
    if (filters.endDate) {
      query = query.lte('date', filters.endDate);
    }
    if (filters.type) {
      query = query.eq('type', filters.type);
    }
    if (filters.category) {
      query = query.eq('category', filters.category);
    }
    if (filters.payment_method) {
      query = query.eq('payment_method', filters.payment_method);
    }

    // Apply pagination
    const from = pagination.page * pagination.limit;
    const to = from + pagination.limit - 1;
    query = query.range(from, to);

    const { data, error } = await query;

    if (error) {
      throw new AppError(`Failed to fetch transactions: ${error.message}`, 500);
    }

    res.json({
      success: true,
      data: data || [],
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        count: data?.length || 0,
      },
    });
  }
);

/**
 * Get a single transaction by ID
 * GET /api/transactions/:id
 */
export const getTransactionById = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { id } = req.params;

    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new AppError('Transaction not found', 404);
      }
      throw new AppError(`Failed to fetch transaction: ${error.message}`, 500);
    }

    res.json({
      success: true,
      data,
    });
  }
);

/**
 * Create a new transaction
 * POST /api/transactions
 */
export const createTransaction = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const input: CreateTransactionInput = req.body;

    // Validation
    if (!input.amount || input.amount <= 0) {
      throw new AppError('Amount must be greater than 0', 400);
    }
    if (!input.type) {
      throw new AppError('Type is required', 400);
    }
    if (!['income', 'expense', 'fixed'].includes(input.type)) {
      throw new AppError('Invalid transaction type', 400);
    }

    // Prepare data
    const transactionData = {
      user_id: userId,
      amount: input.amount,
      description: input.description || null,
      type: input.type,
      category: input.category || null,
      emoji: input.emoji || null,
      date: input.date || new Date().toISOString().split('T')[0],
      payment_method: input.payment_method || null,
    };

    const { data, error } = await supabase
      .from('transactions')
      .insert(transactionData)
      .select()
      .single();

    if (error) {
      throw new AppError(`Failed to create transaction: ${error.message}`, 500);
    }

    res.status(201).json({
      success: true,
      data,
      message: 'Transaction created successfully',
    });
  }
);

/**
 * Update a transaction
 * PUT /api/transactions/:id
 */
export const updateTransaction = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { id } = req.params;
    const input: UpdateTransactionInput = req.body;

    // Check if transaction exists and belongs to user
    const { data: existing, error: fetchError } = await supabase
      .from('transactions')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existing) {
      throw new AppError('Transaction not found', 404);
    }

    // Validate type if provided
    if (input.type && !['income', 'expense', 'fixed'].includes(input.type)) {
      throw new AppError('Invalid transaction type', 400);
    }

    // Prepare update data (only include provided fields)
    const updateData: any = {};
    if (input.amount !== undefined) updateData.amount = input.amount;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.type !== undefined) updateData.type = input.type;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.emoji !== undefined) updateData.emoji = input.emoji;
    if (input.date !== undefined) updateData.date = input.date;
    if (input.payment_method !== undefined) updateData.payment_method = input.payment_method;

    const { data, error } = await supabase
      .from('transactions')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new AppError(`Failed to update transaction: ${error.message}`, 500);
    }

    res.json({
      success: true,
      data,
      message: 'Transaction updated successfully',
    });
  }
);

/**
 * Delete a transaction
 * DELETE /api/transactions/:id
 */
export const deleteTransaction = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { id } = req.params;

    // Check if transaction exists and belongs to user
    const { data: existing, error: fetchError } = await supabase
      .from('transactions')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existing) {
      throw new AppError('Transaction not found', 404);
    }

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      throw new AppError(`Failed to delete transaction: ${error.message}`, 500);
    }

    res.json({
      success: true,
      message: 'Transaction deleted successfully',
    });
  }
);

/**
 * Get transaction statistics
 * GET /api/transactions/stats
 */
export const getTransactionStats = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const filters = req.query as unknown as TransactionFilters;

    let query = supabase
      .from('transactions')
      .select('amount, type, date')
      .eq('user_id', userId);

    // Apply filters
    if (filters.startDate) {
      query = query.gte('date', filters.startDate);
    }
    if (filters.endDate) {
      query = query.lte('date', filters.endDate);
    }
    if (filters.type) {
      query = query.eq('type', filters.type);
    }

    const { data, error } = await query;

    if (error) {
      throw new AppError(`Failed to fetch stats: ${error.message}`, 500);
    }

    // Calculate statistics
    const stats = {
      total: data?.length || 0,
      totalIncome: 0,
      totalExpense: 0,
      totalFixed: 0,
      netAmount: 0,
    };

    data?.forEach((transaction) => {
      const amount = parseFloat(transaction.amount.toString());
      if (transaction.type === 'income') {
        stats.totalIncome += amount;
      } else if (transaction.type === 'expense') {
        stats.totalExpense += amount;
      } else if (transaction.type === 'fixed') {
        stats.totalFixed += amount;
      }
    });

    stats.netAmount = stats.totalIncome - stats.totalExpense - stats.totalFixed;

    res.json({
      success: true,
      data: stats,
    });
  }
);


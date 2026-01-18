import { Request, Response } from 'express';
import { supabase } from '../config/supabase';
import { AppError, asyncHandler } from '../utils/errors';
import { hashPassword, verifyPassword, generateToken } from '../utils/auth';
import type { RegisterInput, LoginInput, ChangePasswordInput } from '../types/auth';

/**
 * Register a new user
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req: Request, res: Response) => {
  const input: RegisterInput = req.body;

  // Validate input
  if (!input.email || !input.password) {
    throw new AppError('Email and password are required', 400);
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(input.email)) {
    throw new AppError('Invalid email format', 400);
  }

  // Validate password length
  if (input.password.length < 6) {
    throw new AppError('Password must be at least 6 characters long', 400);
  }

  // Check if user already exists
  const { data: existingUser, error: checkError } = await supabase
    .from('profiles')
    .select('id, email')
    .eq('email', input.email.toLowerCase().trim())
    .single();

  if (checkError && checkError.code !== 'PGRST116') {
    throw new AppError(`Failed to check existing user: ${checkError.message}`, 500);
  }

  if (existingUser) {
    throw new AppError('User with this email already exists', 409);
  }

  // Hash password
  const passwordHash = await hashPassword(input.password);

  // Create user profile
  const { data: newUser, error: createError } = await supabase
    .from('profiles')
    .insert({
      email: input.email.toLowerCase().trim(),
      password_hash: passwordHash,
      full_name: input.full_name?.trim() || null,
    })
    .select('id, email, full_name, created_at, updated_at')
    .single();

  if (createError) {
    throw new AppError(`Failed to create user: ${createError.message}`, 500);
  }

  // Generate JWT token
  const token = generateToken({
    userId: newUser.id,
    email: newUser.email!,
  });

  res.status(201).json({
    success: true,
    token,
    user: {
      id: newUser.id,
      email: newUser.email!,
      full_name: newUser.full_name,
    },
    message: 'User registered successfully',
  });
});

/**
 * Login user
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const input: LoginInput = req.body;

  // Validate input
  if (!input.email || !input.password) {
    throw new AppError('Email and password are required', 400);
  }

  // Find user by email
  const { data: user, error: findError } = await supabase
    .from('profiles')
    .select('id, email, password_hash, full_name')
    .eq('email', input.email.toLowerCase().trim())
    .single();

  if (findError || !user) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.password_hash) {
    throw new AppError('Invalid email or password', 401);
  }

  // Verify password
  const isValidPassword = await verifyPassword(input.password, user.password_hash);

  if (!isValidPassword) {
    throw new AppError('Invalid email or password', 401);
  }

  // Generate JWT token
  const token = generateToken({
    userId: user.id,
    email: user.email!,
  });

  res.json({
    success: true,
    token,
    user: {
      id: user.id,
      email: user.email!,
      full_name: user.full_name,
    },
    message: 'Login successful',
  });
});

/**
 * Change user password
 * POST /api/auth/change-password
 * Requires authentication
 */
export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const input: ChangePasswordInput = req.body;

  // Validate input
  if (!input.currentPassword || !input.newPassword) {
    throw new AppError('Current password and new password are required', 400);
  }

  if (input.newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters long', 400);
  }

  // Get user with password hash
  const { data: user, error: findError } = await supabase
    .from('profiles')
    .select('password_hash')
    .eq('id', userId)
    .single();

  if (findError || !user) {
    throw new AppError('User not found', 404);
  }

  if (!user.password_hash) {
    throw new AppError('Password not set for this user', 400);
  }

  // Verify current password
  const isValidPassword = await verifyPassword(input.currentPassword, user.password_hash);

  if (!isValidPassword) {
    throw new AppError('Current password is incorrect', 401);
  }

  // Hash new password
  const newPasswordHash = await hashPassword(input.newPassword);

  // Update password
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ password_hash: newPasswordHash })
    .eq('id', userId);

  if (updateError) {
    throw new AppError(`Failed to update password: ${updateError.message}`, 500);
  }

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
});

/**
 * Get current user info
 * GET /api/auth/me
 * Requires authentication
 */
export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const { data: user, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, created_at, updated_at')
    .eq('id', userId)
    .single();

  if (error || !user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      email: user.email!,
      full_name: user.full_name,
    },
  });
});











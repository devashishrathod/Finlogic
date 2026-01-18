import { Request, Response } from 'express';
import { supabase } from '../config/supabase';
import { AppError, asyncHandler } from '../utils/errors';
import type { UpdateProfileInput } from '../types/profiles';

/**
 * Get current user's profile
 * GET /api/profiles/me
 */
export const getMyProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, created_at, updated_at')
    .eq('id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new AppError('Profile not found', 404);
    }
    throw new AppError(`Failed to fetch profile: ${error.message}`, 500);
  }

  res.json({
    success: true,
    data,
  });
});

/**
 * Update current user's profile
 * PUT /api/profiles/me
 */
export const updateMyProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const input: UpdateProfileInput = req.body;

  // Prepare update data
  const updateData: any = {};
  if (input.full_name !== undefined) {
    updateData.full_name = input.full_name.trim() || null;
  }
  if (input.email !== undefined) {
    updateData.email = input.email.trim() || null;
  }

  // Update profile
  const { data, error } = await supabase
    .from('profiles')
    .update(updateData)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    throw new AppError(`Failed to update profile: ${error.message}`, 500);
  }

  res.json({
    success: true,
    data,
    message: 'Profile updated successfully',
  });
});

/**
 * Get profile by ID (for admin or same user)
 * GET /api/profiles/:id
 */
export const getProfileById = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Users can only view their own profile
  if (id !== userId) {
    throw new AppError('Unauthorized to view this profile', 403);
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, created_at, updated_at')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new AppError('Profile not found', 404);
    }
    throw new AppError(`Failed to fetch profile: ${error.message}`, 500);
  }

  res.json({
    success: true,
    data,
  });
});


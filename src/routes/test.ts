import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { supabase } from '../config/supabase';

const router = Router();

/**
 * Test endpoint to check Supabase connection
 * GET /api/test/connection
 */
router.get('/connection', async (req, res) => {
  try {
    // Test connection by querying a simple table
    const { data, error } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);

    if (error) {
      return res.status(500).json({
        success: false,
        error: 'Failed to connect to Supabase',
        details: error.message,
      });
    }

    res.json({
      success: true,
      message: 'Successfully connected to Supabase',
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Connection test failed',
      details: error.message,
    });
  }
});

/**
 * Test endpoint to check authentication
 * GET /api/test/auth
 * Requires: Authorization header with Bearer token
 */
router.get('/auth', authenticate, (req, res) => {
  res.json({
    success: true,
    message: 'Authentication successful',
    user: req.user,
  });
});

export default router;


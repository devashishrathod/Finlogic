import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getMyProfile,
  updateMyProfile,
  getProfileById,
} from '../controllers/profiles';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Routes
router.get('/me', getMyProfile);
router.put('/me', updateMyProfile);
router.get('/:id', getProfileById);

export default router;


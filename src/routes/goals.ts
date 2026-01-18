import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getGoals,
  getGoalById,
  createGoal,
  updateGoal,
  deleteGoal,
  addDeposit,
  deleteDeposit,
  applyInterest,
} from '../controllers/goals';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Routes
router.get('/', getGoals);
router.get('/:id', getGoalById);
router.post('/', createGoal);
router.put('/:id', updateGoal);
router.delete('/:id', deleteGoal);

// Deposit routes
router.post('/:id/deposits', addDeposit);
router.delete('/:goalId/deposits/:depositId', deleteDeposit);

// Interest route
router.post('/:id/apply-interest', applyInterest);

export default router;


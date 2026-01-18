import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactionStats,
} from '../controllers/transactions';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Routes
router.get('/stats', getTransactionStats);
router.get('/:id', getTransactionById);
router.get('/', getTransactions);
router.post('/', createTransaction);
router.put('/:id', updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;


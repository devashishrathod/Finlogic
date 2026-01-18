import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getLoans,
  getLoanById,
  createLoan,
  updateLoan,
  deleteLoan,
  addPayment,
  deletePayment,
  calculateScheduleEndpoint,
} from '../controllers/loans';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Routes
router.post('/calculate-schedule', calculateScheduleEndpoint); // Must be before /:id
router.get('/', getLoans);
router.get('/:id', getLoanById);
router.post('/', createLoan);
router.put('/:id', updateLoan);
router.delete('/:id', deleteLoan);

// Payment routes
router.post('/:id/payments', addPayment);
router.delete('/:loanId/payments/:paymentId', deletePayment);

export default router;


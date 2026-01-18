import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getCreditCharges,
  getCreditChargeById,
  createCreditCharge,
  updateCreditCharge,
  deleteCreditCharge,
  addInstallment,
  deleteInstallment,
  getCreditRefunds,
  getCreditRefundById,
  createCreditRefund,
  updateCreditRefund,
  deleteCreditRefund,
  calculateCreditBalance,
} from '../controllers/credit';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Balance route (must be before other routes)
router.get('/balance', calculateCreditBalance);

// Charges routes
router.get('/charges', getCreditCharges);
router.get('/charges/:id', getCreditChargeById);
router.post('/charges', createCreditCharge);
router.put('/charges/:id', updateCreditCharge);
router.delete('/charges/:id', deleteCreditCharge);

// Installments routes
router.post('/charges/:id/installments', addInstallment);
router.delete('/charges/:chargeId/installments/:installmentId', deleteInstallment);

// Refunds routes
router.get('/refunds', getCreditRefunds);
router.get('/refunds/:id', getCreditRefundById);
router.post('/refunds', createCreditRefund);
router.put('/refunds/:id', updateCreditRefund);
router.delete('/refunds/:id', deleteCreditRefund);

export default router;


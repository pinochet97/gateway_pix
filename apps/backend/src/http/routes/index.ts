import { Router } from 'express';
import { healthRoutes } from './healthRoutes';
import { authRoutes } from './authRoutes';
import clientRoutes from './clientRoutes';
import chargeRoutes from './chargeRoutes';
import payoutRoutes from './payoutRoutes';
import auditRoutes from './auditRoutes';
import dashboardRoutes from './dashboardRoutes';
import clientPortalRoutes from './clientPortalRoutes';

const router = Router();

// Health routes (no prefix)
router.use('/', healthRoutes);

// Auth routes
router.use('/auth', authRoutes);

// Dashboard routes
router.use('/dashboard', dashboardRoutes);

// Client routes
router.use('/clients', clientRoutes);

// Charge routes (Pix Cobrança)
router.use('/charges', chargeRoutes);

// Payout routes (Pix Payout)
router.use('/payouts', payoutRoutes);

// Audit log routes
router.use('/audit', auditRoutes);

// Client Portal routes
router.use('/', clientPortalRoutes);

export { router as apiRoutes };

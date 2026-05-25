import express from 'express';
import homeLoanRoutes from './homeloan/homeloanRoutes.js';
import mortgageLoanRoutes from './mortgageloan/mortgageLoanRoutes.js';

const router = express.Router();
router.use('/home-loan', homeLoanRoutes);
router.use('/mortgage-loan', mortgageLoanRoutes);
export default router;
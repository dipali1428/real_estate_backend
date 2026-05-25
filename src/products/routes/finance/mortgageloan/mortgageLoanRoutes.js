import express from 'express';
import { getAllMortgageLoanPlans } from '../../../controller/finance/mortgageloan/mortgageLoanController.js';
const router = express.Router();
router.get('/plans', getAllMortgageLoanPlans);
export default router;

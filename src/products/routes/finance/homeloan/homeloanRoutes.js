import express from 'express';
import { getAllHomeLoanPlans } from '../../../controller/finance/homeloan/homeLoanController.js';
const router = express.Router();
router.get('/plans', getAllHomeLoanPlans);
export default router;

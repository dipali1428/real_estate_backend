import express from 'express';
import { getAllCattleInsurance } from '../../../controller/finance/cattleinsurance/cattleInsuranceController.js';

const router = express.Router();

router.get('/all', getAllCattleInsurance);

export default router;

import express from 'express';
import cattleInsuranceRoutes from '../insurance/cattleinsurance/cattleInsuranceRoutes.js';

const router = express.Router();

router.use('/cattle-insurance', cattleInsuranceRoutes);

export default router;
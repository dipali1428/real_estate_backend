import express from 'express';
import cattleInsuranceRoutes from '../insurance/cattleinsurance/cattleInsuranceRoutes.js';
import petInsuranceRoutes from '../insurance/petinsurance/petInsuranceRoutes.js';

const router = express.Router();

router.use('/cattle-insurance', cattleInsuranceRoutes);
router.use('/pet-insurance', petInsuranceRoutes);

export default router;
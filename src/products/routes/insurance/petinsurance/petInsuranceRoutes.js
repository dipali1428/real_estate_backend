import express from 'express';
import { getAllPetInsurance } from '../../../controller/insurance/petinsurance/petInsuranceController.js';

const router = express.Router();

router.get('/all', getAllPetInsurance);

export default router;

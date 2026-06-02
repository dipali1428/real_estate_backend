import express from 'express';
import { getAllEducationLoans } from '../../../controller/finance/educationloan/educationLoanController.js';

const router = express.Router();

router.get('/all', getAllEducationLoans);

export default router;

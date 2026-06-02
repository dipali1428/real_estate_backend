import express from 'express';
import { getAllCreditCards } from '../../../controller/finance/creditcard/creditcardController.js';
const router = express.Router();

router.get('/plans', getAllCreditCards);

export default router;

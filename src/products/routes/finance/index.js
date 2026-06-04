import express from 'express';
import homeLoanRoutes from './homeloan/homeloanRoutes.js';
import mortgageLoanRoutes from './mortgageloan/mortgageLoanRoutes.js';
import creditcardRoutes from './creditcard/creditcardRoutes.js';
import educationLoanRoutes from './educationloan/educationLoanRoutes.js';


const router = express.Router();
router.use('/home-loan', homeLoanRoutes);
router.use('/mortgage-loan', mortgageLoanRoutes);
router.use('/credit-card', creditcardRoutes);
router.use('/education-loan', educationLoanRoutes);


export default router;
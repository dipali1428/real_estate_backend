import express from 'express';
import * as aifController from '../../../controller/investments/aif/aifController.js';
import { authenticateToken } from '../../../../middleware/authMiddleware.js';

const router = express.Router();

/**
 * @route   GET /api/products/investments/aif/funds
 * @desc    Get all AIF funds
 * @access  Public
 */
router.get('/funds', aifController. getAllAIFFunds);

/**
 * @route   POST /api/products/investments/aif/meetings/schedule
 * @desc    Schedule a meeting for AIF fund
 * @access  Private (Registered Users)
 */
router.post('/meetings/schedule', authenticateToken, aifController.scheduleMeeting);

export default router;

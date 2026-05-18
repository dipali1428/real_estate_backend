import express from 'express';
import * as aifController from '../../../controller/investments/aif/aifController.js';
import { authenticateToken } from '../../../../middleware/authMiddleware.js';
const router = express.Router();
router.get('/funds', aifController.getAIFFunds);
router.get('/funds/:id', aifController.getAIFFundDetails);
router.post('/meetings/schedule', authenticateToken, aifController.scheduleAIFMeeting);
router.get('/meetings/status/:id', aifController.getAIFMeetingStatus);
export default router;

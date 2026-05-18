import express from 'express';
import * as pmsController from '../../../controller/investments/pms/pmsController.js';
import { authenticateToken } from '../../../../middleware/authMiddleware.js';
import { requireUnlistedUser } from '../../../../middleware/roleMiddleware.js';
const router = express.Router();
router.get('/funds', authenticateToken, pmsController.getAllPMSFunds);
router.post('/meetings/schedule', authenticateToken, pmsController.schedulePMSMeeting);
router.get('/meetings/status/:id', authenticateToken, pmsController.getPMSMeetingStatus);
export default router;

import express from 'express';
import { authenticateToken } from '../../../../middleware/authMiddleware.js';
import {createMeeting,getMyMeetings,updateMeeting,} from '../../../controller/investments/nps/meeting.controller.js';
import { requireDsaAndCustomer } from '../../../../middleware/roleMiddleware.js';
const router = express.Router();
/**
 * Create Meeting
 */
router.post('/schedule', authenticateToken, requireDsaAndCustomer, createMeeting);
/**
 * Get My Meetings
 */
router.get('/my-meetings', authenticateToken,requireDsaAndCustomer, getMyMeetings);
/**
 * Update Meeting (Reschedule)
 */
router.put('/:id', authenticateToken,requireDsaAndCustomer, updateMeeting);

export default router;
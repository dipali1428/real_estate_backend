import express from 'express';

import { authenticateToken } from '../../middleware/authMiddleware.js';
import { getDirectorProfile } from '../../controllers/DirectorController/directorController.js';

const router = express.Router();

router.get('/get-director-profile', authenticateToken, getDirectorProfile);

export default router;
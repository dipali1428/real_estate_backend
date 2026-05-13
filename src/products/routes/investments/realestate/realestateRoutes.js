
import express from 'express';
import { getAllProperties, getPropertyById } from '../../../controller/investments/realesatate/realestateController.js';

const router = express.Router();

// Frontend-facing routes - only GET methods for displaying data
router.get('/properties', getAllProperties);
router.get('/properties/:id', getPropertyById);

export default router;
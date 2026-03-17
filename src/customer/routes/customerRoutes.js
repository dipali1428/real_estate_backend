import express from "express";
import { requireUnlistedUser } from "../../middleware/roleMiddleware.js";

import { createGoal } from "../controllers/goalplanner/createGoal.js";
import { getGoals } from "../controllers/goalplanner/getGoals.js";
import { getGoalById } from "../controllers/goalplanner/getGoalById.js";
import { updateGoal } from "../controllers/goalplanner/updateGoal.js";
import { deleteGoal } from "../controllers/goalplanner/deleteGoal.js";
import { calculateGoal } from "../controllers/goalplanner/calculateGoal.js";
import { goalProgress } from "../controllers/goalplanner/goalProgress.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.post("/create-goal",authenticateToken, requireUnlistedUser, createGoal);
router.get("/my-goals",authenticateToken,requireUnlistedUser, getGoals);
router.get("/goal/:goal_id", authenticateToken,requireUnlistedUser, getGoalById);
router.put("/update-goal/:goal_id",authenticateToken, requireUnlistedUser, updateGoal);
router.delete("/delete-goal/:goal_id",authenticateToken, requireUnlistedUser, deleteGoal);
router.post("/calculate-goal",authenticateToken,requireUnlistedUser, calculateGoal);
router.get("/goal-progress/:goal_id", authenticateToken,requireUnlistedUser, goalProgress);

export default router;
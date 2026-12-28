
import { Router } from "express";
import { generateTasks } from "../controllers/ai.controller.js";

const router = Router();

router.post("/generate-tasks", generateTasks);

export default router;

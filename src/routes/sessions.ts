import { Router } from "express";
import {
  getSessionsByUser,
  getMessagesBySession,
  getMessagesByDate,
} from "../controllers/sessions.js";

const router = Router();

// Specific static-segment routes must come before parameterized ones
router.get("/user/:userId/date/:date", getMessagesByDate);
router.get("/:userId", getSessionsByUser);
router.get("/:sessionId/messages", getMessagesBySession);

export default router;

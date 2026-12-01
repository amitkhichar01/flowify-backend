import { Router } from "express";
import {
  getSessionsByUser,
  getMessagesBySession,

} from "../controllers/sessions.js";

const router = Router();

router.get("/:userId", getSessionsByUser);
router.get("/:sessionId/messages", getMessagesBySession);

export default router;

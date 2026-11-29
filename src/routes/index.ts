import { Router } from "express";
import usersRouter from "./users.js";
import sessionsRouter from "./sessions.js";
import chatRouter from "./chat.js";
import env from "../config/env.ts";

const router = Router();

router.use("/status", (req, res) => {
  return res.json({ status: "ok", environment: env.NODE_ENV });
});

router.use("/users", usersRouter);
router.use("/sessions", sessionsRouter);
router.use("/chat", chatRouter);

export default router;

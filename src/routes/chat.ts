import { Router } from "express";
import { chatStream } from "../controllers/chat.js";

const router = Router();

router.post("/", chatStream);

export default router;

import { Router } from "express";
import { resolveUser } from "../controllers/users.js";

const router = Router();

router.post("/", resolveUser);

export default router;

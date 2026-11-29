import { type Request, type Response } from "express";
import { randomUUID } from "crypto";
import { UserModel } from "../models/user.js";
import env from "../config/env.ts";

const COOKIE_NAME = "visitorId";
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60 * 1000; // 1 year

export const resolveUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const existingVisitorId: string | undefined = req.cookies[COOKIE_NAME];

    if (existingVisitorId) {
      const user = await UserModel.findOne({ visitorId: existingVisitorId }).lean();
      if (user) {
        res.status(200).json({ user });
        return;
      }
    }

    const visitorId = randomUUID();
    const user = await UserModel.create({ visitorId });

    res.cookie(COOKIE_NAME, visitorId, {
      httpOnly: true,
      secure:   env.NODE_ENV === "production",
      sameSite: "none",
      maxAge:   COOKIE_MAX_AGE,
    });

    res.status(201).json({ user });
  } catch (err) {
    console.error("[users] resolveUser error:", err);
    res.status(500).json({ error: "INTERNAL_ERROR", message: "Failed to resolve user" });
  }
};

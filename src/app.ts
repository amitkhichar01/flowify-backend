import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middleware/errorHandler.js";
import routes from "./routes/index.js";

const createApp = (): Express => {
  const app = express();

  // Security & CORS
  app.use(cors({ origin: [ "http://localhost:3000",
      "http://localhost:3001",
      "http://localhost:5173",
      "http://localhost:5174",], credentials: true,  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"], }));

  // Cookie parsing
  app.use(cookieParser());

  // Body parsing
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Routes
  app.use("/api", routes);

  // Error handling
  app.use(errorHandler);

  return app;
};

export default createApp;

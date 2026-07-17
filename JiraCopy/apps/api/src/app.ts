import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { prisma } from "./database/prisma";
import { errorHandler } from "./middleware/error.middleware";
import { notFound } from "./middleware/notFound.middleware";
import { requestId } from "./middleware/requestId.middleware";
import { projectActivityRouter } from "./modules/activity/activity.routes";
import authRoutes from "./modules/auth/auth.routes";
import { projectColumnsRouter } from "./modules/columns/columns.routes";
import { commentsRouter, issueCommentsRouter } from "./modules/comments/comments.routes";
import {
  columnIssuesRouter,
  issuesRouter,
  projectIssuesRouter,
} from "./modules/issues/issues.routes";
import { labelsRouter, projectLabelsRouter } from "./modules/labels/labels.routes";
import { projectsRouter, workspaceProjectsRouter } from "./modules/projects/projects.routes";
import workspacesRoutes from "./modules/workspaces/workspaces.routes";

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(requestId);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.get("/ready", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ status: "ok", database: "connected" });
    } catch {
      res.status(503).json({ status: "error", database: "disconnected" });
    }
  });

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/workspaces/:workspaceId/projects", workspaceProjectsRouter);
  app.use("/api/v1/workspaces", workspacesRoutes);
  app.use("/api/v1/projects/:projectId/columns/:columnId/issues", columnIssuesRouter);
  app.use("/api/v1/projects/:projectId/columns", projectColumnsRouter);
  app.use("/api/v1/projects/:projectId/issues", projectIssuesRouter);
  app.use("/api/v1/projects/:projectId/labels", projectLabelsRouter);
  app.use("/api/v1/projects/:projectId/activity", projectActivityRouter);
  app.use("/api/v1/projects", projectsRouter);
  app.use("/api/v1/issues/:issueId/comments", issueCommentsRouter);
  app.use("/api/v1/issues", issuesRouter);
  app.use("/api/v1/labels", labelsRouter);
  app.use("/api/v1/comments", commentsRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

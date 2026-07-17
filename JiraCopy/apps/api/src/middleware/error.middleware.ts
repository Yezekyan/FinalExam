import type { NextFunction, Request, Response } from "express";
import { Prisma } from "../generated/prisma";
import { ZodError } from "zod";
import { AppError } from "../shared/errors/AppError";
import { ErrorCodes } from "../shared/errors/errorCodes";
import { logger } from "../shared/logger";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const requestId = req.id ?? "unknown";

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(
        { requestId, code: err.code, method: req.method, path: req.path, err },
        err.message
      );
    } else {
      logger.warn(
        { requestId, code: err.code, method: req.method, path: req.path, status: err.statusCode },
        err.message
      );
    }
    res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, requestId },
    });
    return;
  }

  if (err instanceof ZodError) {
    logger.warn({ requestId, method: req.method, path: req.path }, "Unhandled ZodError");
    res.status(400).json({
      error: {
        code: ErrorCodes.VALIDATION_ERROR,
        message: "Request validation failed.",
        requestId,
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    logger.error(
      { requestId, prismaCode: err.code, method: req.method, path: req.path },
      "Unhandled Prisma error"
    );
    res.status(500).json({
      error: { code: ErrorCodes.INTERNAL_ERROR, message: "Something went wrong.", requestId },
    });
    return;
  }

  logger.error({ requestId, method: req.method, path: req.path, err }, "Unhandled error");
  res.status(500).json({
    error: { code: ErrorCodes.INTERNAL_ERROR, message: "Something went wrong.", requestId },
  });
}

import type { NextFunction, Request, Response } from "express";
import { AppError } from "../shared/errors/AppError";
import { ErrorCodes } from "../shared/errors/errorCodes";

export function notFound(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, ErrorCodes.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`));
}

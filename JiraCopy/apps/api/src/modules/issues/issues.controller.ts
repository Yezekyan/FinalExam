import type { Request } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { toActivityDTO, toIssueDTO } from "./issues.mapper";
import { issuesService } from "./issues.service";
import type { ListColumnIssuesQuery, ListProjectIssuesQuery } from "@flowboard/contracts";

function currentUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token.");
  }
  return req.user.id;
}

export const issuesController = {
  create: asyncHandler(async (req, res) => {
    const issue = await issuesService.createIssue(currentUserId(req), req.params.projectId, req.body);
    res.status(201).json({ data: toIssueDTO(issue) });
  }),

  get: asyncHandler(async (req, res) => {
    const issue = await issuesService.getIssue(currentUserId(req), req.params.issueId);
    res.status(200).json({ data: toIssueDTO(issue) });
  }),

  update: asyncHandler(async (req, res) => {
    const issue = await issuesService.updateIssue(currentUserId(req), req.params.issueId, req.body);
    res.status(200).json({ data: toIssueDTO(issue) });
  }),

  move: asyncHandler(async (req, res) => {
    const issue = await issuesService.moveIssue(currentUserId(req), req.params.issueId, req.body);
    res.status(200).json({ data: toIssueDTO(issue) });
  }),

  remove: asyncHandler(async (req, res) => {
    await issuesService.deleteIssue(currentUserId(req), req.params.issueId);
    res.status(200).json({ data: { deleted: true } });
  }),

  activity: asyncHandler(async (req, res) => {
    const activity = await issuesService.getIssueActivity(currentUserId(req), req.params.issueId);
    res.status(200).json({ data: activity.map(toActivityDTO) });
  }),

  listProjectIssues: asyncHandler(async (req, res) => {
    const query = req.query as unknown as ListProjectIssuesQuery;
    const { items, meta } = await issuesService.listProjectIssues(
      currentUserId(req),
      req.params.projectId,
      query
    );
    res.status(200).json({ data: items.map(toIssueDTO), meta });
  }),

  listColumnIssues: asyncHandler(async (req, res) => {
    const query = req.query as unknown as ListColumnIssuesQuery;
    const { items, meta } = await issuesService.listColumnIssues(
      currentUserId(req),
      req.params.projectId,
      req.params.columnId,
      query
    );
    res.status(200).json({ data: items.map(toIssueDTO), meta });
  }),
};

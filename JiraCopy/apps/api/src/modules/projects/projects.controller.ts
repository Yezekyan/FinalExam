import type { Request } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import {
  toBoardColumnDTO,
  toProjectDTO,
  toProjectListItemDTO,
  toProjectMemberDTO,
  toProjectWithRoleDTO,
} from "./projects.mapper";
import { projectsService } from "./projects.service";

function currentUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token.");
  }
  return req.user.id;
}

export const projectsController = {

  list: asyncHandler(async (req, res) => {
    const projects = await projectsService.listProjects(currentUserId(req), req.params.workspaceId);
    res.status(200).json({ data: projects.map(toProjectListItemDTO) });
  }),

  create: asyncHandler(async (req, res) => {
    const { project, membership } = await projectsService.createProject(
      currentUserId(req),
      req.params.workspaceId,
      req.body
    );
    res.status(201).json({ data: toProjectWithRoleDTO(project, membership.role) });
  }),

  get: asyncHandler(async (req, res) => {
    const { project, projectMembership } = await projectsService.getProject(
      currentUserId(req),
      req.params.projectId
    );
    res.status(200).json({ data: toProjectWithRoleDTO(project, projectMembership.role) });
  }),

  update: asyncHandler(async (req, res) => {
    const project = await projectsService.updateProject(
      currentUserId(req),
      req.params.projectId,
      req.body
    );
    res.status(200).json({ data: toProjectDTO(project) });
  }),

  remove: asyncHandler(async (req, res) => {
    await projectsService.deleteProject(currentUserId(req), req.params.projectId);
    res.status(200).json({ data: { deleted: true } });
  }),

  listMembers: asyncHandler(async (req, res) => {
    const members = await projectsService.listMembers(currentUserId(req), req.params.projectId);
    res.status(200).json({ data: members.map(toProjectMemberDTO) });
  }),

  addMember: asyncHandler(async (req, res) => {
    const member = await projectsService.addMember(
      currentUserId(req),
      req.params.projectId,
      req.body
    );
    res.status(201).json({ data: toProjectMemberDTO(member) });
  }),

  updateMember: asyncHandler(async (req, res) => {
    const member = await projectsService.updateMemberRole(
      currentUserId(req),
      req.params.projectId,
      req.params.userId,
      req.body
    );
    res.status(200).json({ data: toProjectMemberDTO(member) });
  }),

  removeMember: asyncHandler(async (req, res) => {
    await projectsService.removeMember(currentUserId(req), req.params.projectId, req.params.userId);
    res.status(200).json({ data: { removed: true } });
  }),

  board: asyncHandler(async (req, res) => {
    const { context, columns } = await projectsService.getBoard(
      currentUserId(req),
      req.params.projectId
    );
    res.status(200).json({
      data: {
        project: toProjectWithRoleDTO(context.project, context.projectMembership.role),
        columns: columns.map((column) => toBoardColumnDTO(column, context.project.key)),
      },
    });
  }),
};

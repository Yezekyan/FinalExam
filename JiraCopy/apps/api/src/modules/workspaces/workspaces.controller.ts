import type { Request } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { toWorkspaceDTO, toWorkspaceMemberDTO, toWorkspaceWithRoleDTO } from "./workspaces.mapper";
import { workspacesService } from "./workspaces.service";

function currentUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token.");
  }
  return req.user.id;
}

export const workspacesController = {
  list: asyncHandler(async (req, res) => {
    const memberships = await workspacesService.listWorkspaces(currentUserId(req));
    res.status(200).json({
      data: memberships.map((m) => toWorkspaceWithRoleDTO(m.workspace, m.role)),
    });
  }),

  create: asyncHandler(async (req, res) => {
    const { workspace, membership } = await workspacesService.createWorkspace(
      currentUserId(req),
      req.body
    );
    res.status(201).json({ data: toWorkspaceWithRoleDTO(workspace, membership.role) });
  }),

  get: asyncHandler(async (req, res) => {
    const { workspace, membership } = await workspacesService.getWorkspace(
      currentUserId(req),
      req.params.workspaceId
    );
    res.status(200).json({ data: toWorkspaceWithRoleDTO(workspace, membership.role) });
  }),

  update: asyncHandler(async (req, res) => {
    const workspace = await workspacesService.updateWorkspace(
      currentUserId(req),
      req.params.workspaceId,
      req.body
    );
    res.status(200).json({ data: toWorkspaceDTO(workspace) });
  }),

  remove: asyncHandler(async (req, res) => {
    await workspacesService.deleteWorkspace(currentUserId(req), req.params.workspaceId);
    res.status(200).json({ data: { deleted: true } });
  }),

  listMembers: asyncHandler(async (req, res) => {
    const members = await workspacesService.listMembers(currentUserId(req), req.params.workspaceId);
    res.status(200).json({ data: members.map(toWorkspaceMemberDTO) });
  }),

  addMember: asyncHandler(async (req, res) => {
    const member = await workspacesService.addMember(
      currentUserId(req),
      req.params.workspaceId,
      req.body
    );
    res.status(201).json({ data: toWorkspaceMemberDTO(member) });
  }),

  updateMember: asyncHandler(async (req, res) => {
    const member = await workspacesService.updateMemberRole(
      currentUserId(req),
      req.params.workspaceId,
      req.params.userId,
      req.body
    );
    res.status(200).json({ data: toWorkspaceMemberDTO(member) });
  }),

  removeMember: asyncHandler(async (req, res) => {
    await workspacesService.removeMember(
      currentUserId(req),
      req.params.workspaceId,
      req.params.userId
    );
    res.status(200).json({ data: { removed: true } });
  }),
};

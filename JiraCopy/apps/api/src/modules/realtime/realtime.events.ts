import { randomUUID } from "node:crypto";
import { getIO } from "../../shared/socket/io";
import { logger } from "../../shared/logger";
import { realtimeRepository } from "./realtime.repository";
import { projectRoom } from "./realtime.rooms";
import type { RealtimeEnvelope, RealtimeEventName } from "@flowboard/contracts";

export { RealtimeEvents } from "@flowboard/contracts";
export type { RealtimeEventName } from "@flowboard/contracts";

export async function publishProjectEvent(event: {
  type: RealtimeEventName;
  projectId: string;
  actorId: string;
  payload: unknown;
  actor?: { id: string; displayName: string };
}): Promise<void> {
  const io = getIO();
  if (!io) {
    return;
  }

  const room = io.sockets.adapter.rooms.get(projectRoom(event.projectId));
  if (!room || room.size === 0) {
    return;
  }

  try {
    const actor = event.actor ?? (await realtimeRepository.findActorSummary(event.actorId));
    if (!actor) {
      logger.warn({ actorId: event.actorId, type: event.type }, "realtime: actor not found, event dropped");
      return;
    }

    const envelope: RealtimeEnvelope = {
      eventId: randomUUID(),
      type: event.type,
      projectId: event.projectId,
      actor,
      payload: event.payload,
      occurredAt: new Date().toISOString(),
    };

    io.to(projectRoom(event.projectId)).emit(event.type, envelope);
  } catch (err) {
    logger.warn({ err, type: event.type, projectId: event.projectId }, "realtime: emit failed");
  }
}

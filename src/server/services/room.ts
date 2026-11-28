import "server-only";
import { getDb } from "@/server/db";
import { loadRoom, type Room } from "./room-data";
import { getSessionUser } from "./session";

export type { Room, RoomBox, RoomItem, RoomSlot } from "./room-data";

/** 내 방. 로그인이 안 됐으면 null */
export async function getRoom(): Promise<Room | null> {
  const user = await getSessionUser();
  if (!user) return null;
  return loadRoom(getDb(), user.id);
}

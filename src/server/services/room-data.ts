import "server-only";
import { asc, eq } from "drizzle-orm";
import { characters, items, roomPlacements, type Db } from "@/server/db";
import roomSlotsJson from "../../../seed/room-slots.json";
import { roomSlotsSchema } from "../../../seed/schema";
import type { Tx } from "./lists";

// 방 화면(S10 홈의 방 영역, S18)이 그릴 것. 세션을 모르므로 PGlite 테스트에서 바로 부른다.
// 슬롯 위치는 DB가 아니라 seed/room-slots.json에서 읽는다(캔버스 대비 %).

const layout = roomSlotsSchema.parse(roomSlotsJson);

export type RoomBox = { x: number; y: number; w: number; h: number };

export type RoomSlot = {
  key: (typeof roomPlacements.slotKey.enumValues)[number];
  slotType: (typeof items.slotType.enumValues)[number];
  label: string;
  /** 꾸미기는 캐릭터 기준점에 붙어 칸이 없다 */
  box: RoomBox | null;
};

export type RoomItem = {
  id: string;
  name: string;
  category: (typeof items.category.enumValues)[number];
  setId: string | null;
  /** 에셋을 만들기 전에는 null. 화면이 단색 도형으로 그린다 */
  assetPath: string | null;
};

export type Room = {
  slots: RoomSlot[];
  characterBox: RoomBox;
  character: { typeId: string; name: string } | null;
  placements: { slotKey: RoomSlot["key"]; item: RoomItem }[];
};

const SLOTS: RoomSlot[] = layout.slots.map((slot) => ({
  key: slot.key as RoomSlot["key"],
  slotType: slot.slotType,
  label: slot.label,
  box: slot.box,
}));

/** 한 사람의 방: 슬롯 칸, 캐릭터, 놓인 아이템 */
export async function loadRoom(tx: Tx | Db, userId: string): Promise<Room> {
  const [character] = await tx
    .select({ typeId: characters.characterTypeId, name: characters.name })
    .from(characters)
    .where(eq(characters.userId, userId))
    .limit(1);

  const placed = await tx
    .select({
      slotKey: roomPlacements.slotKey,
      id: items.id,
      name: items.name,
      category: items.category,
      setId: items.setId,
      assetPath: items.assetPath,
    })
    .from(roomPlacements)
    .innerJoin(items, eq(items.id, roomPlacements.itemId))
    .where(eq(roomPlacements.userId, userId))
    .orderBy(asc(roomPlacements.slotKey));

  return {
    slots: SLOTS,
    characterBox: layout.character.box,
    character: character ?? null,
    placements: placed.map(({ slotKey, ...item }) => ({ slotKey, item })),
  };
}

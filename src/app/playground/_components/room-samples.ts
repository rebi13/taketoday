import roomSlots from "../../../../seed/room-slots.json";
import items from "../../../../seed/items.json";
import type { RoomData, RoomItemData } from "@/widgets/room-view";

// RoomView 견본. 슬롯 위치와 아이템은 실제 시드 파일에서 가져온다.

const base: Omit<RoomData, "placements" | "character"> = {
  slots: roomSlots.slots as RoomData["slots"],
  characterBox: roomSlots.character.box,
};

const item = (id: string): RoomItemData => {
  const found = items.find((i) => i.id === id)!;
  return {
    id: found.id,
    name: found.name,
    category: found.category as RoomItemData["category"],
    setId: found.setId,
    assetPath: found.asset,
  };
};

export const EMPTY_ROOM: RoomData = {
  ...base,
  character: { typeId: "dust-bunny", name: "먼지" },
  placements: [],
};

/** 시작 선물만 놓은 방(S09 직후) */
export const STARTER_ROOM: RoomData = {
  ...base,
  character: { typeId: "cat", name: "보리" },
  placements: [
    { slotKey: "furniture_left", item: item("starter-01") },
    { slotKey: "floor_deco_1", item: item("starter-02") },
    { slotKey: "furniture_right", item: item("starter-03") },
  ],
};

/** 슬롯 10칸을 모두 채운 방 */
export const FULL_ROOM: RoomData = {
  ...base,
  character: { typeId: "hamster", name: "콩이" },
  placements: [
    { slotKey: "wallpaper", item: item("shop-02") },
    { slotKey: "floor", item: item("shop-05") },
    { slotKey: "window", item: item("shop-08") },
    { slotKey: "wall_deco_1", item: item("shop-18") },
    { slotKey: "wall_deco_2", item: item("shop-16") },
    { slotKey: "furniture_left", item: item("shop-11") },
    { slotKey: "furniture_right", item: item("shop-14") },
    { slotKey: "floor_deco_1", item: item("shop-20") },
    { slotKey: "floor_deco_2", item: item("shop-22") },
    { slotKey: "costume", item: item("shop-25") },
  ],
};

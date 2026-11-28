// 화면이 server/services의 Room을 그대로 넘긴다. 필요한 모양만 적는다

/** 4:3 캔버스 대비 % */
export type RoomBoxData = { x: number; y: number; w: number; h: number };

export type RoomSlotType =
  | "wallpaper"
  | "floor"
  | "window"
  | "furniture_left"
  | "furniture_right"
  | "wall_deco"
  | "floor_deco"
  | "costume";

export type RoomItemCategory =
  | "wallpaper"
  | "floor"
  | "window_view"
  | "furniture_large"
  | "furniture"
  | "prop"
  | "costume";

export type RoomItemData = {
  id: string;
  name: string;
  category: RoomItemCategory;
  setId: string | null;
  assetPath: string | null;
};

export type RoomData = {
  slots: {
    key: string;
    slotType: RoomSlotType;
    label: string;
    box: RoomBoxData | null;
  }[];
  characterBox: RoomBoxData;
  character: { typeId: string; name: string } | null;
  placements: { slotKey: string; item: RoomItemData }[];
};

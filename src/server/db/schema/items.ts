import "server-only";
import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  integer,
  pgEnum,
  pgTable,
  real,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth";

// 상점 아이템(시드 전용)과 사용자의 인벤토리·방 배치(기획서 7.3·16장, 구현 계획 4장·8장).
// 값의 종류는 seed/schema.ts와 같게 맞춘다(seed-compat.test.ts).

/** 아이템이 들어가는 슬롯 종류. wall_deco·floor_deco는 슬롯이 두 칸씩 있다 */
export const slotType = pgEnum("slot_type", [
  "wallpaper",
  "floor",
  "window",
  "furniture_left",
  "furniture_right",
  "wall_deco",
  "floor_deco",
  "costume",
]);

/** 방의 슬롯 10칸. seed/room-slots.json의 key와 같다 */
export const roomSlotKey = pgEnum("room_slot_key", [
  "wallpaper",
  "floor",
  "window",
  "wall_deco_1",
  "wall_deco_2",
  "furniture_left",
  "furniture_right",
  "floor_deco_1",
  "floor_deco_2",
  "costume",
]);

/** 가격대 카테고리(기획서 7.2) */
export const itemCategory = pgEnum("item_category", [
  "wallpaper",
  "floor",
  "window_view",
  "furniture_large",
  "furniture",
  "prop",
  "costume",
]);

/** starter = 시작 선물(무료, 온보딩에서 지급), shop = 상점 판매 */
export const itemAcquisition = pgEnum("item_acquisition", ["starter", "shop"]);

/** 캐릭터 꾸미기가 붙는 기준점 */
export const costumeAnchor = pgEnum("costume_anchor", ["head", "body", "paws"]);

export const itemSets = pgTable("item_sets", {
  id: text("id").primaryKey(), // seed: "cozy-morning", "green-room", "night-desk"
  name: text("name").notNull(),
  sortOrder: smallint("sort_order").notNull(),
});

export const items = pgTable(
  "items",
  {
    id: text("id").primaryKey(), // seed: "starter-01", "shop-01" …
    name: text("name").notNull(),
    slotType: slotType("slot_type").notNull(),
    category: itemCategory("category").notNull(),
    price: integer("price").notNull(),
    acquisition: itemAcquisition("acquisition").notNull(),
    setId: text("set_id").references(() => itemSets.id),
    costumeAnchor: costumeAnchor("costume_anchor"),
    /** 에셋 제작 전에는 null. 화면은 단색 도형 임시 에셋으로 그린다 */
    assetPath: text("asset_path"),
    /** 시드 파일 순서. 상점 목록 정렬에 쓴다 */
    sortOrder: smallint("sort_order").notNull(),
  },
  (t) => [
    check("items_price_non_negative", sql`${t.price} >= 0`),
    // 시작 선물은 무료, 판매 아이템은 값이 있다
    check(
      "items_starter_free",
      sql`(${t.acquisition} = 'starter') = (${t.price} = 0)`,
    ),
    // 꾸미기만 기준점이 있다
    check(
      "items_costume_anchor",
      sql`(${t.slotType} = 'costume') = (${t.costumeAnchor} is not null)`,
    ),
  ],
);

/** 보유 아이템. 같은 아이템은 하나만 가진다(기획서 7.3, 중복 구매 불가) */
export const inventories = pgTable(
  "inventories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id),
    acquiredAt: timestamp("acquired_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  // 인덱스가 아니라 제약으로 둔다. room_placements가 이 두 열을 외래 키로 가리킨다
  (t) => [unique("inventories_user_item_unique").on(t.userId, t.itemId)],
);

/**
 * 방 배치. 슬롯 한 칸에 아이템 하나, 같은 아이템은 한 칸에만.
 * 보유한 아이템만 놓도록 인벤토리를 (user_id, item_id)로 가리킨다.
 * 아이템 종류와 슬롯이 맞는지는 서비스(server/domain)가 확인한다
 */
export const roomPlacements = pgTable(
  "room_placements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slotKey: roomSlotKey("slot_key").notNull(),
    itemId: text("item_id").notNull(),
    /** 2단계 자유 배치 대비 좌표(캔버스 대비 %). MVP 슬롯 배치에서는 비워 둔다(구현 계획 8장) */
    x: real("x"),
    y: real("y"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("room_placements_user_slot_unique").on(t.userId, t.slotKey),
    uniqueIndex("room_placements_user_item_unique").on(t.userId, t.itemId),
    foreignKey({
      name: "room_placements_inventory_fk",
      columns: [t.userId, t.itemId],
      foreignColumns: [inventories.userId, inventories.itemId],
    }).onDelete("cascade"),
    check(
      "room_placements_coords_range",
      sql`(${t.x} is null or ${t.x} between 0 and 100) and (${t.y} is null or ${t.y} between 0 and 100)`,
    ),
  ],
);

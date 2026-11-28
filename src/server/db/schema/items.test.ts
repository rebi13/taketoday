import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { and, count, eq } from "drizzle-orm";
import {
  inventories,
  isUniqueViolation,
  items,
  roomPlacements,
  users,
  type Db,
} from "@/server/db";
import { applySeed, loadSeed } from "@/server/db/seed/apply";
import { createTestDb } from "@/server/db/testing";

// 아이템 시드와 인벤토리·배치 제약을 실제 SQL로 확인한다(PGlite, ADR 0010).
// 구매(#30)·배치(#31)가 기대는 "같은 아이템 하나만", "슬롯 한 칸에 하나", "가진 것만 놓기"를
// DB가 막는지 본다.

let db: Db;
let close: () => Promise<void>;
let userId: string;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.transaction((tx) => applySeed(tx, loadSeed()));
});

afterAll(async () => {
  await close();
});

beforeEach(async () => {
  [{ id: userId }] = await db
    .insert(users)
    .values({ email: `tester-${crypto.randomUUID()}@example.test` })
    .returning({ id: users.id });
});

/** 실패한 쿼리의 Postgres 오류 코드(드라이버 오류는 cause에 감싸져 온다) */
async function pgError(query: Promise<unknown>) {
  const error = await query.then(
    () => null,
    (e: unknown) => e,
  );
  const cause = (error as { cause?: { code?: string; constraint?: string } })
    ?.cause;
  return { error, code: cause?.code, constraint: cause?.constraint };
}

describe("아이템 시드", () => {
  it("30종(시작 선물 3, 판매 27)이 들어가고 다시 돌려도 같다", async () => {
    await db.transaction((tx) => applySeed(tx, loadSeed()));
    const rows = await db
      .select({ acquisition: items.acquisition, n: count() })
      .from(items)
      .groupBy(items.acquisition);
    expect(Object.fromEntries(rows.map((r) => [r.acquisition, r.n]))).toEqual({
      starter: 3,
      shop: 27,
    });
  });

  it("시작 선물은 무료여야 한다", async () => {
    const { code, constraint } = await pgError(
      db.update(items).set({ price: 100 }).where(eq(items.id, "starter-01")),
    );
    expect(code).toBe("23514");
    expect(constraint).toBe("items_starter_free");
  });
});

describe("인벤토리", () => {
  it("같은 아이템은 하나만 가진다", async () => {
    await db.insert(inventories).values({ userId, itemId: "shop-01" });
    const { error } = await pgError(
      db.insert(inventories).values({ userId, itemId: "shop-01" }),
    );
    expect(isUniqueViolation(error, "inventories_user_item_unique")).toBe(true);
  });
});

describe("방 배치", () => {
  beforeEach(async () => {
    await db.insert(inventories).values([
      { userId, itemId: "shop-16" }, // 동그란 벽시계(벽 장식)
      { userId, itemId: "shop-17" }, // 액자 세 개(벽 장식)
    ]);
  });

  it("가진 아이템을 슬롯에 놓는다", async () => {
    await db.insert(roomPlacements).values([
      { userId, slotKey: "wall_deco_1", itemId: "shop-16" },
      { userId, slotKey: "wall_deco_2", itemId: "shop-17" },
    ]);
    const placed = await db
      .select({ slotKey: roomPlacements.slotKey, x: roomPlacements.x })
      .from(roomPlacements)
      .where(eq(roomPlacements.userId, userId));
    expect(placed).toHaveLength(2);
    expect(placed.every((p) => p.x === null)).toBe(true);
  });

  it("가지지 않은 아이템은 놓을 수 없다", async () => {
    const { code, constraint } = await pgError(
      db
        .insert(roomPlacements)
        .values({ userId, slotKey: "wall_deco_1", itemId: "shop-18" }),
    );
    expect(code).toBe("23503");
    expect(constraint).toBe("room_placements_inventory_fk");
  });

  it("슬롯 한 칸에는 하나만", async () => {
    await db
      .insert(roomPlacements)
      .values({ userId, slotKey: "wall_deco_1", itemId: "shop-16" });
    const { error } = await pgError(
      db
        .insert(roomPlacements)
        .values({ userId, slotKey: "wall_deco_1", itemId: "shop-17" }),
    );
    expect(isUniqueViolation(error, "room_placements_user_slot_unique")).toBe(
      true,
    );
  });

  it("같은 아이템을 두 칸에 놓을 수 없다", async () => {
    await db
      .insert(roomPlacements)
      .values({ userId, slotKey: "wall_deco_1", itemId: "shop-16" });
    const { error } = await pgError(
      db
        .insert(roomPlacements)
        .values({ userId, slotKey: "wall_deco_2", itemId: "shop-16" }),
    );
    expect(isUniqueViolation(error, "room_placements_user_item_unique")).toBe(
      true,
    );
  });

  it("인벤토리에서 빠지면 배치도 함께 빠진다", async () => {
    await db
      .insert(roomPlacements)
      .values({ userId, slotKey: "wall_deco_1", itemId: "shop-16" });
    await db
      .delete(inventories)
      .where(
        and(eq(inventories.userId, userId), eq(inventories.itemId, "shop-16")),
      );
    const [{ n }] = await db
      .select({ n: count() })
      .from(roomPlacements)
      .where(eq(roomPlacements.userId, userId));
    expect(n).toBe(0);
  });
});

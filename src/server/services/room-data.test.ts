import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  characterTypes,
  characters,
  inventories,
  items,
  roomPlacements,
  users,
  type Db,
} from "@/server/db";
import { createTestDb } from "@/server/db/testing";
import { loadRoom } from "./room-data";

// 방 화면이 읽는 값을 실제 SQL로 확인한다(PGlite, ADR 0010).

let db: Db;
let close: () => Promise<void>;
let userId: string;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  await db
    .insert(characterTypes)
    .values({ id: "cat", name: "고양이", sortOrder: 1 });
  await db.insert(items).values(
    (["starter-01", "starter-02"] as const).map((id, index) => ({
      id,
      name: index === 0 ? "기본 침대" : "기본 러그",
      slotType:
        index === 0 ? ("furniture_left" as const) : ("floor_deco" as const),
      category: index === 0 ? ("furniture_large" as const) : ("prop" as const),
      price: 0,
      acquisition: "starter" as const,
      sortOrder: index + 1,
    })),
  );
  [{ id: userId }] = await db
    .insert(users)
    .values({ email: "tester@example.test" })
    .returning({ id: users.id });
});

afterEach(async () => {
  await close();
});

describe("loadRoom", () => {
  it("빈 방: 슬롯 10칸과 캐릭터 자리, 놓인 것 없음", async () => {
    const room = await loadRoom(db, userId);
    expect(room.slots).toHaveLength(10);
    expect(room.slots.find((s) => s.key === "costume")?.box).toBeNull();
    expect(room.characterBox.w).toBeGreaterThan(0);
    expect(room.character).toBeNull();
    expect(room.placements).toEqual([]);
  });

  it("캐릭터와 놓인 아이템을 돌려주고 다른 사람 것은 섞지 않는다", async () => {
    const [{ id: otherId }] = await db
      .insert(users)
      .values({ email: "other@example.test" })
      .returning({ id: users.id });
    await db
      .insert(characters)
      .values({ userId, characterTypeId: "cat", name: "보리" });
    await db.insert(inventories).values([
      { userId, itemId: "starter-01" },
      { userId: otherId, itemId: "starter-02" },
    ]);
    await db.insert(roomPlacements).values([
      { userId, slotKey: "furniture_left", itemId: "starter-01" },
      { userId: otherId, slotKey: "floor_deco_1", itemId: "starter-02" },
    ]);

    const room = await loadRoom(db, userId);
    expect(room.character).toEqual({ typeId: "cat", name: "보리" });
    expect(room.placements).toEqual([
      {
        slotKey: "furniture_left",
        item: {
          id: "starter-01",
          name: "기본 침대",
          category: "furniture_large",
          setId: null,
          assetPath: null,
        },
      },
    ]);
  });
});

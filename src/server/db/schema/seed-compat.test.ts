import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { z } from "zod";
import {
  roomSlotsSchema,
  type conditionTagSchema,
  type itemSchema,
  type missionTemplateSchema,
  type seasonSchema,
} from "../../../../seed/schema";
import {
  roomSlotKey,
  type costumeAnchor,
  type itemAcquisition,
  type itemCategory,
  type slotType,
} from "./items";
import type { ConditionTag, Season, difficulty } from "./missions";

type Values<T extends { enumValues: readonly string[] }> =
  T["enumValues"][number];
type ItemField<K extends keyof z.infer<typeof itemSchema>> = z.infer<
  typeof itemSchema
>[K];

// DB 스키마의 값 종류가 seed/schema.ts와 어긋나면 시드 적재(#10)가 깨진다.
describe("시드 스키마와 DB 스키마의 값 종류", () => {
  it("조건 태그", () => {
    expectTypeOf<ConditionTag>().toEqualTypeOf<
      z.infer<typeof conditionTagSchema>
    >();
  });

  it("계절", () => {
    expectTypeOf<Season>().toEqualTypeOf<z.infer<typeof seasonSchema>>();
  });

  it("난이도", () => {
    expectTypeOf<(typeof difficulty.enumValues)[number]>().toEqualTypeOf<
      z.infer<typeof missionTemplateSchema>["difficulty"]
    >();
  });

  it("아이템 슬롯 종류·카테고리·얻는 방법·꾸미기 기준점", () => {
    expectTypeOf<Values<typeof slotType>>().toEqualTypeOf<
      ItemField<"slotType">
    >();
    expectTypeOf<Values<typeof itemCategory>>().toEqualTypeOf<
      ItemField<"category">
    >();
    expectTypeOf<Values<typeof itemAcquisition>>().toEqualTypeOf<
      ItemField<"acquisition">
    >();
    expectTypeOf<Values<typeof costumeAnchor> | null>().toEqualTypeOf<
      ItemField<"costumeAnchor">
    >();
  });
});

describe("방 슬롯 key", () => {
  it("seed/room-slots.json의 key와 room_slot_key enum이 같다", () => {
    const slots = roomSlotsSchema.parse(
      JSON.parse(
        readFileSync(join(process.cwd(), "seed/room-slots.json"), "utf-8"),
      ),
    ).slots;
    expect(slots.map((slot) => slot.key).sort()).toEqual(
      [...roomSlotKey.enumValues].sort(),
    );
  });
});

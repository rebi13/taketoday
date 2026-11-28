import { cva } from "class-variance-authority";
import Image from "next/image";
import type { CSSProperties } from "react";
import { CharacterFigure } from "@/entities/character";
import { cn } from "@/shared/lib/utils";
import type {
  RoomBoxData,
  RoomData,
  RoomItemData,
  RoomSlotType,
} from "./types";

// 캐릭터가 사는 방(S10 홈의 방 영역, S18). 4:3 캔버스에 seed/room-slots.json의 % 위치로
// 슬롯 10칸을 겹쳐 그린다. 레이어 순서는 globals.css의 --z-* 토큰.
// 에셋을 만들기 전(assetPath가 null)에는 세트 색의 단색 도형으로 그린다(#46에서 교체).

type Props = {
  room: RoomData;
  /** view = 보기만(홈), decorate = 빈 슬롯도 점선으로 보여 줌(S18) */
  mode?: "view" | "decorate";
  className?: string;
};

const layer: Record<RoomSlotType, string> = {
  wallpaper: "z-(--z-wallpaper)",
  floor: "z-(--z-flooring)",
  window: "z-(--z-window)",
  wall_deco: "z-(--z-wall-decor)",
  furniture_left: "z-(--z-furniture)",
  furniture_right: "z-(--z-furniture)",
  floor_deco: "z-(--z-floor)",
  costume: "z-(--z-costume)",
};

/** 임시 도형의 색: 세트 대표색, 세트가 없으면 중립색 */
const itemColor = cva("", {
  variants: {
    set: {
      "cozy-morning": "bg-item-cozy-morning",
      "green-room": "bg-item-green-room",
      "night-desk": "bg-item-night-desk",
      none: "bg-item-neutral",
    },
  },
  defaultVariants: { set: "none" },
});

/** 임시 도형의 모양: 카테고리별 */
const itemShape = cva("absolute border border-foreground/20", {
  variants: {
    category: {
      // 벽지·바닥·창밖은 칸을 채운다. 색이 진해 보이지 않게 연하게
      wallpaper: "inset-0 border-0 opacity-50",
      floor: "inset-0 border-0 opacity-70",
      window_view: "inset-[6%] rounded-sm border-0",
      furniture_large: "inset-x-0 bottom-0 h-full rounded-xl",
      furniture: "inset-x-[10%] bottom-0 h-full rounded-xl",
      prop: "inset-x-[8%] bottom-0 h-[85%] rounded-[40%]",
      costume: "inset-x-[25%] top-0 h-[22%] rounded-full",
    },
  },
});

const setKey = (setId: string | null) =>
  setId === "cozy-morning" || setId === "green-room" || setId === "night-desk"
    ? setId
    : "none";

const position = (box: RoomBoxData): CSSProperties => ({
  left: `${box.x}%`,
  top: `${box.y}%`,
  width: `${box.w}%`,
  height: `${box.h}%`,
});

export function RoomView({ room, mode = "view", className }: Props) {
  const placedBySlot = new Map(room.placements.map((p) => [p.slotKey, p.item]));
  const placedNames = room.placements.map((p) => p.item.name);
  const label = [
    room.character ? `${room.character.name}의 방` : "방",
    placedNames.length ? placedNames.join(", ") : "아직 놓인 것이 없어요",
  ].join(": ");
  const costume = placedBySlot.get("costume");

  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "@container relative aspect-4/3 w-full overflow-hidden rounded-2xl border bg-room-wall shadow-card",
        className,
      )}
    >
      {room.slots.map((slot) => {
        if (!slot.box) return null;
        const item = placedBySlot.get(slot.key);
        return (
          <div
            key={slot.key}
            aria-hidden
            className={cn("absolute", layer[slot.slotType])}
            style={position(slot.box)}
          >
            <SlotBackground slotType={slot.slotType} />
            {item ? (
              <PlacedItem item={item} />
            ) : (
              mode === "decorate" &&
              !["wallpaper", "floor", "window"].includes(slot.slotType) && (
                <span className="absolute inset-[4%] flex items-center justify-center rounded-lg border-2 border-dashed border-foreground/25 p-[4%] text-center text-[2.4cqw] leading-tight text-foreground/50">
                  {slot.label}
                </span>
              )
            )}
          </div>
        );
      })}

      <div
        aria-hidden
        className="absolute z-(--z-character)"
        style={position(room.characterBox)}
      >
        {room.character && (
          <CharacterFigure
            typeId={room.character.typeId}
            className="size-full"
          />
        )}
        {costume && (
          <div className="absolute inset-0 z-(--z-costume)">
            <PlacedItem item={costume} />
          </div>
        )}
      </div>
    </div>
  );
}

/** 슬롯이 비었을 때도 늘 보이는 기본 배경(기획서 16.1 기본 배경 3종) */
function SlotBackground({ slotType }: { slotType: RoomSlotType }) {
  if (slotType === "floor")
    return <div className="absolute inset-0 bg-room-floor" />;
  if (slotType === "window")
    return (
      <div className="absolute inset-0 rounded-md bg-room-frame">
        <div className="absolute inset-[6%] rounded-sm bg-room-sky" />
      </div>
    );
  return null;
}

function PlacedItem({ item }: { item: RoomItemData }) {
  if (item.assetPath) {
    return (
      <Image
        src={item.assetPath}
        alt=""
        fill
        sizes="40vw"
        className="object-contain object-bottom"
      />
    );
  }
  return (
    <div
      className={cn(
        itemShape({ category: item.category }),
        itemColor({ set: setKey(item.setId) }),
      )}
    />
  );
}

/** 방을 불러오는 동안 자리만 잡아 둔다(4:3) */
export function RoomViewSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("aspect-4/3 w-full rounded-2xl bg-muted", className)}
    />
  );
}

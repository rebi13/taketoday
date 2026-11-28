import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getRoom } from "@/server/services";
import { RoomView, RoomViewSkeleton } from "@/widgets/room-view";

// S18 방 꾸미기. 4:3 캔버스에 슬롯 10칸. 빈 칸은 점선으로 보여 준다.
// 슬롯을 눌러 아이템 고르기(P14)는 #31, 상점(S19)은 #30에서 붙인다.
export default function RoomPage() {
  return (
    <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-6">
      <h1 className="text-xl font-semibold">방</h1>
      <div className="w-full max-w-3xl">
        <Suspense fallback={<RoomViewSkeleton />}>
          <Room />
        </Suspense>
      </div>
      <p className="text-sm text-muted-foreground">
        점선 칸에 가구와 소품을 놓을 수 있어요. 상점은 곧 열려요.
      </p>
    </main>
  );
}

async function Room() {
  const room = await getRoom();
  if (!room) redirect("/login");
  return <RoomView room={room} mode="decorate" />;
}

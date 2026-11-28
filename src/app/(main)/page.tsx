import { Settings } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getRoom, getTodayRecommendations } from "@/server/services";
import { Button } from "@/shared/ui/button";
import { RoomView, RoomViewSkeleton } from "@/widgets/room-view";
import { TodayRecommendations } from "@/widgets/today-recommendations";

// S10 홈. 방 영역과 오늘의 추천·적립 예정 n/10.
// 840 미만은 방 아래에 추천, 이상은 왼쪽 방·오른쪽 추천(구현 계획 2.3 ⑥).
// 세로가 짧은 화면(가로 모드)은 방을 작게 접어 추천과 완료 버튼이 보이게 한다.
// 설정은 탭이 아니라 홈 상단에서 들어간다(screen-flow 세부 선택 ④).
export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-6 short:pt-2">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">오늘챙김</h1>
        <Button asChild variant="ghost" size="icon" aria-label="설정">
          <Link href="/settings">
            <Settings aria-hidden />
          </Link>
        </Button>
      </header>
      <div className="flex flex-col gap-4 wide:grid wide:grid-cols-2 wide:items-start wide:gap-6">
        <section
          aria-label="방"
          className="w-full max-w-2xl short:max-w-56 wide:sticky wide:top-4"
        >
          <Suspense fallback={<RoomViewSkeleton />}>
            <HomeRoom />
          </Suspense>
        </section>
        <div className="flex w-full max-w-2xl flex-col">
          <Suspense>
            <Today />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function HomeRoom() {
  const room = await getRoom();
  if (!room) return null;
  // 방 영역을 누르면 S18 방 꾸미기로(screen-flow)
  return (
    <Link
      href="/room"
      aria-label="방 꾸미기로 가기"
      className="block rounded-2xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <RoomView room={room} />
    </Link>
  );
}

async function Today() {
  const today = await getTodayRecommendations();
  if (!today) redirect("/login");
  // 날짜가 바뀌면(자정을 넘겨 다시 그리면) 낙관적 상태와 연출을 새로 시작한다
  return <TodayRecommendations key={today.date} today={today} />;
}

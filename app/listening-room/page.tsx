import RoomPlanner from "@/components/room-planner";
import { pageMetadata } from "@/lib/pages";
import { intents, type Space } from "@/lib/room";

export const metadata = pageMetadata("/listening-room");

export default async function Page({ searchParams }: PageProps<"/listening-room">) {
  const { intent } = await searchParams;
  const known = typeof intent === "string" && Object.hasOwn(intents, intent);
  const initial = known ? (intent as Space["intent"]) : "ambient";
  return <RoomPlanner key={initial} intent={initial} />;
}

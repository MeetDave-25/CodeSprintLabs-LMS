import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PlayerScreen } from "./player-screen";

export const metadata: Metadata = { title: "Live quiz" };

export default async function PlayPinPage(props: PageProps<"/play/[pin]">) {
  const { pin } = await props.params;
  const user = await requireUser();
  const game = await db.liveGame.findUnique({ where: { pin }, select: { id: true } });
  if (!game) redirect("/play");
  return <PlayerScreen pin={pin} defaultNickname={user.name.split(" ")[0]} />;
}

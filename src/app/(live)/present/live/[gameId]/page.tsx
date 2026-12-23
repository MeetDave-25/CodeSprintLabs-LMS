import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProgramAccess } from "@/lib/auth";
import { HostScreen } from "./host-screen";

export const metadata: Metadata = { title: "Live quiz" };

export default async function PresentLivePage(props: PageProps<"/present/live/[gameId]">) {
  const { gameId } = await props.params;
  const game = await db.liveGame.findUnique({ where: { id: gameId }, select: { id: true, quizId: true, quiz: { select: { programId: true } } } });
  if (!game) redirect("/admin");
  await requireProgramAccess(game.quiz.programId);
  return <HostScreen gameId={game.id} backHref={`/admin/programs/${game.quiz.programId}/quizzes/${game.quizId}`} />;
}

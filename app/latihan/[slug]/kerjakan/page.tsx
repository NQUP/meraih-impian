import { notFound, redirect } from "next/navigation";
import { QuizPlayer } from "@/components/quiz-player";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { snapshotSchema } from "@/lib/quiz";
import { z } from "zod";
export default async function TakeQuizPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{attempt?:string}>}) {
  const [{slug},{attempt},session]=await Promise.all([params,searchParams,requireUser()]);
  if (!attempt || !z.string().uuid().safeParse(attempt).success) redirect(`/latihan/${slug}`);
  const data=await prisma.quizAttempt.findFirst({where:{id:attempt,userId:session.id},include:{answers:true,quiz:{select:{slug:true}}}});
  if(!data)notFound();
  if(data.status==="COMPLETED")redirect(`/hasil/${attempt}`);
  const snapshot=snapshotSchema.parse(data.snapshot);
  if(data.quiz.slug!==slug&&snapshot.slug!==slug)notFound();
  const questions=snapshot.questions.map(q=>({id:q.id,content:q.content,imageUrl:q.imageUrl,questionType:q.questionType,options:q.options}));
  const initialAnswers=Object.fromEntries(data.answers.flatMap(a=>a.selectedLabel?[[a.questionId,a.selectedLabel]]:[]));
  // The dynamic server render provides an authoritative reference for the client countdown.
  // eslint-disable-next-line react-hooks/purity
  return <QuizPlayer attemptId={data.id} title={snapshot.title} expiresAt={data.expiresAt?.toISOString()??null} serverNow={Date.now()} questions={questions} initialAnswers={initialAnswers} />;
}

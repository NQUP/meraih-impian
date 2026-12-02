import { notFound, redirect } from "next/navigation";
import { QuizPlayer } from "@/components/quiz-player";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function TakeQuizPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ attempt?: string }> }) {
  const [{ slug }, { attempt }, session] = await Promise.all([params, searchParams, requireUser()]);
  if (!attempt) redirect(`/latihan/${slug}`);

  const quizAttempt = await prisma.quizAttempt.findFirst({
    where: { id: attempt, userId: session.id, status: "IN_PROGRESS" },
    include: {
      answers: true,
      quiz: {
        include: {
          quizQuestions: {
            orderBy: { sortOrder: "asc" },
            include: {
              question: {
                include: {
                  options: { orderBy: { sortOrder: "asc" } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!quizAttempt || quizAttempt.quiz.slug !== slug) notFound();
  const questions = quizAttempt.quiz.quizQuestions.map((relation) => ({ id: relation.question.id, content: relation.question.content, options: relation.question.options.map((option) => ({ label: option.label, content: option.content })) }));
  const initialAnswers = Object.fromEntries(quizAttempt.answers.filter((answer) => answer.selectedLabel).map((answer) => [answer.questionId, answer.selectedLabel as string]));
  return <QuizPlayer attemptId={quizAttempt.id} durationMinutes={quizAttempt.quiz.durationMinutes} startedAt={quizAttempt.startedAt.toISOString()} questions={questions} initialAnswers={initialAnswers} />;
}
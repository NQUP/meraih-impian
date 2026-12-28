import { z } from "zod";
export const snapshotSchema = z.object({
  title: z.string(), slug: z.string(), passingScore: z.number(), type: z.enum(["PRACTICE", "TRYOUT"]),
  questions: z.array(z.object({ id: z.string(), content: z.string(), imageUrl: z.string().nullable(),
    correctAnswer: z.string(), explanation: z.string().nullable(), options: z.array(z.object({label:z.string(),content:z.string()})) })),
});
export type QuizSnapshot = z.infer<typeof snapshotSchema>;
export function scoreAnswers(snapshot: QuizSnapshot, selected: ReadonlyMap<string,string>) {
  const rows = snapshot.questions.map(q => {
    const value = selected.get(q.id);
    const selectedLabel = value && q.options.some(o => o.label === value) ? value : null;
    return {questionId:q.id, selectedLabel, isCorrect:selectedLabel === q.correctAnswer};
  });
  const correctCount = rows.filter(r=>r.isCorrect).length;
  return { rows, correctCount, totalCount: rows.length, score: rows.length ? correctCount / rows.length * 100 : 0 };
}
export function isExpired(expiresAt: Date | null, now = Date.now()) {
  return expiresAt !== null && expiresAt.getTime() <= now;
}

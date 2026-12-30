import type { Prisma } from "@prisma/client";

// Don't let a student obtain the key to an upcoming/active ranked tryout
// through the unranked generator. Unscheduled tryouts remain excluded.
export function randomPracticePool(now:Date):Prisma.QuestionWhereInput{
 return {status:"PUBLISHED",quizQuestions:{none:{quiz:{status:"PUBLISHED",type:"TRYOUT",OR:[{endsAt:null},{endsAt:{gt:now}}]}}}};
}

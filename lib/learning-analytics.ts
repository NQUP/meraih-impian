import type {Prisma} from "@prisma/client";

export function releasedAttempt(now:Date):Prisma.QuizAttemptWhereInput{
 return {status:"COMPLETED",OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:now}}}]};
}
export type AnswerHistory={questionId:string;isCorrect:boolean|null;question:{subjectId:string;topicId:string|null;subject:{name:string};topic:{name:string}|null}};
export function topicPerformance(history:AnswerHistory[]){
 const groups=new Map<string,{subjectId:string;topicId:string|null;subject:string;topic:string;total:number;correct:number}>();
 for(const a of history){
  const q=a.question,key=q.subjectId+":"+(q.topicId??"");
  const g=groups.get(key)??{subjectId:q.subjectId,topicId:q.topicId,subject:q.subject.name,topic:q.topic?.name??"Tanpa topik",total:0,correct:0};
  g.total++;if(a.isCorrect)g.correct++;groups.set(key,g);
 }
 return [...groups.values()].map(g=>({...g,accuracy:Math.round(g.correct/g.total*100)})).sort((a,b)=>a.accuracy-b.accuracy||b.total-a.total);
}
// Input explicitly newest first; a later correct answer removes an older mistake.
export function outstandingMistakes<T extends {questionId:string;isCorrect:boolean|null}>(history:T[]){
 const seen=new Set<string>();
 return history.filter(a=>{if(seen.has(a.questionId))return false;seen.add(a.questionId);return a.isCorrect!==true;});
}
export async function recentAnswerHistory(db:Prisma.TransactionClient,userId:string,now=new Date()){
 return db.quizAnswer.findMany({where:{attempt:{...releasedAttempt(now),userId}},orderBy:[{attempt:{completedAt:"desc"}},{id:"desc"}],take:2000,select:{questionId:true,isCorrect:true,question:{select:{code:true,content:true,subjectId:true,topicId:true,subject:{select:{name:true}},topic:{select:{name:true}}}}}});
}

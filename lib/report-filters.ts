import type {Prisma} from "@prisma/client";
import {z} from "zod";
import {parseWibDate} from "./tryout";
import {releasedAttempt} from "./learning-analytics";
import {cleanQuery} from "./guided-learning";
type Raw={q?:unknown;level?:unknown;class?:unknown;subject?:unknown;from?:unknown;to?:unknown};
export function reportFilters(raw:Raw){
 const uuid=(v:unknown)=>z.string().uuid().safeParse(v).success?String(v):"";
 const day=(v:unknown)=>typeof v==="string"&&parseWibDate(v+"T00:00")?v:"";
 const q=cleanQuery(raw.q),level=uuid(raw.level),classId=uuid(raw.class),subject=uuid(raw.subject),from=day(raw.from),to=day(raw.to);
 const fromDate=from?parseWibDate(from+"T00:00")!:undefined,toDate=to?new Date(parseWibDate(to+"T00:00")!.getTime()+86400000):undefined;
 const where:Prisma.QuizAttemptWhereInput={...releasedAttempt(new Date()),user:{role:"STUDENT",...(q?{name:{contains:q,mode:"insensitive"}}:{})},quiz:{...(subject?{subjectId:subject}:{}),subject:{...(level?{educationLevelId:level}:{}),...(classId?{classId}:{})}},...(fromDate||toDate?{completedAt:{...(fromDate?{gte:fromDate}:{}),...(toDate?{lt:toDate}:{})}}:{})};
 return {where,values:{q,level,class:classId,subject,from,to}};
}

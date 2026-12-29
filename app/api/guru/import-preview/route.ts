import { previewQuestionImport } from "@/lib/question-import-http";
export async function POST(req:Request){ return previewQuestionImport(req,"TEACHER"); }

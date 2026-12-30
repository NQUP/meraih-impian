export const questionTypes=["SINGLE_CHOICE","MULTIPLE_CHOICE","TRUE_FALSE","SHORT_ANSWER"] as const;
export type QuestionType=typeof questionTypes[number];
export const questionTypeLabels:Record<QuestionType,string>={SINGLE_CHOICE:"Pilihan ganda",MULTIPLE_CHOICE:"Pilihan ganda kompleks",TRUE_FALSE:"Benar / salah",SHORT_ANSWER:"Isian singkat"};
export const optionLabels=["A","B","C","D","E"] as const;
type AnswerQuestion={questionType:QuestionType;options:{label:string;content:string}[]};
export const normalizeText=(s:string)=>s.normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("id-ID");
export function normalizeAnswer(q:AnswerQuestion,value:string|null|undefined):string|null|undefined{
 if(value==null||!value.trim())return null;
 if(q.questionType==="SHORT_ANSWER")return value.length<=200?value.trim():undefined;
 const labels=value.split(",").map(l=>l.trim().toUpperCase());
 if(new Set(labels).size!==labels.length||labels.some(l=>!q.options.some(o=>o.label===l)))return undefined;
 if(q.questionType!=="MULTIPLE_CHOICE"&&labels.length!==1)return undefined;
 return labels.sort().join(",");
}
export function isCorrectAnswer(q:AnswerQuestion&{correctAnswer:string},value:string|null|undefined){
 const answer=normalizeAnswer(q,value);
 if(!answer)return false;
 if(q.questionType==="SHORT_ANSWER")return q.correctAnswer.split("|").some(v=>normalizeText(v)===normalizeText(answer));
 return normalizeAnswer(q,q.correctAnswer)===answer;
}
export function answerDisplay(q:AnswerQuestion,value:string|null|undefined,isKey=false){
 if(!value)return "Belum dijawab";
 if(q.questionType==="SHORT_ANSWER")return isKey?value.split("|").map(s=>s.trim()).join(" / "):value;
 return value.split(",").map(l=>q.options.find(o=>o.label===l)?.content??l).join("; ");
}
type QuestionInput={questionType:QuestionType;correctAnswer:string;optionA?:string;optionB?:string;optionC?:string;optionD?:string;optionE?:string};
export function questionOptions(input:QuestionInput){
 if(input.questionType==="SHORT_ANSWER")return [];
 const options=input.questionType==="TRUE_FALSE"?[{label:"A",content:"Benar"},{label:"B",content:"Salah"}]:optionLabels.flatMap(label=>{const content=input[`option${label}`];return content?[{label,content}]:[]});
 return options.map((o,i)=>({...o,sortOrder:i+1,isCorrect:input.correctAnswer.split(",").map(v=>v.trim().toUpperCase()).includes(o.label)}));
}
export function questionKey(input:QuestionInput){
 return input.questionType==="SHORT_ANSWER"?input.correctAnswer.split("|").map(v=>v.trim()).join(" | "):normalizeAnswer({questionType:input.questionType,options:questionOptions(input)},input.correctAnswer)??"";
}

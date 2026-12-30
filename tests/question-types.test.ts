import {test} from "node:test";
import assert from "node:assert/strict";
import {questionTypes,questionKey,questionOptions,normalizeAnswer,isCorrectAnswer,answerDisplay} from "../lib/question-types";
import {questionSchema} from "../lib/validations";
import {snapshotSchema,scoreAnswers} from "../lib/quiz";
import {mixedBank} from "../prisma/content/mixed-bank";
const id="123e4567-e89b-42d3-a456-426614174000";
const base={code:"X-123",content:"Pertanyaan yang lengkap",subjectId:id,educationLevelId:id,difficulty:1,status:"REVIEW",explanation:"Penjelasan.",optionA:"Satu",optionB:"Dua",optionC:"Tiga",optionD:"Empat",correctAnswer:"A"};
test("soal lama default pilihan ganda; opsi E tidak wajib",()=>{
 const data=questionSchema.parse(base);assert.equal(data.questionType,"SINGLE_CHOICE");assert.equal(questionOptions(data).length,4);
 assert.equal(questionSchema.safeParse({...base,correctAnswer:"E"}).success,false);
 const five=questionSchema.parse({...base,optionE:"Lima",correctAnswer:"E"});assert.equal(questionOptions(five).find(o=>o.isCorrect)?.label,"E");
});
test("kompleks menuntut himpunan tepat; kunci ganda dan opsi kosong ditolak",()=>{
 const q=questionSchema.parse({...base,questionType:"MULTIPLE_CHOICE",correctAnswer:"C,A"});const question={questionType:q.questionType,correctAnswer:questionKey(q),options:questionOptions(q)};
 assert.equal(question.correctAnswer,"A,C");
 assert.equal(isCorrectAnswer(question,"C,A"),true);
 for(const answer of ["A","A,B,C","A,A","Z","A,C,E"])assert.equal(isCorrectAnswer(question,answer),false);
 assert.equal(normalizeAnswer(question,""),null);
 for(const correctAnswer of ["A","A,A","A,Z","A,E"])assert.equal(questionSchema.safeParse({...base,questionType:"MULTIPLE_CHOICE",correctAnswer}).success,false);
});
test("benar/salah memiliki opsi tetap; isian menerima alternatif persis yang dinormalisasi",()=>{
 const tf=questionSchema.parse({...base,questionType:"TRUE_FALSE",correctAnswer:"B"});
 assert.deepEqual(questionOptions(tf).map(o=>o.content),["Benar","Salah"]);
 const s=questionSchema.parse({...base,questionType:"SHORT_ANSWER",correctAnswer:"Jakarta | DKI Jakarta"});
 const q={questionType:s.questionType,correctAnswer:questionKey(s),options:questionOptions(s)};
 assert.deepEqual(q.options,[]);
 assert.equal(isCorrectAnswer(q," DKI  JAKARTA "),true);
 assert.equal(isCorrectAnswer(q,"jak"),false);
 assert.equal(isCorrectAnswer(q,"jakarta selatan"),false);
 assert.equal(isCorrectAnswer(q,null),false);
 assert.equal(normalizeAnswer(q,"x".repeat(201)),undefined);
 assert.equal(answerDisplay(q,"DKI | Jakarta"),"DKI | Jakarta");
 assert.equal(answerDisplay(q,q.correctAnswer,true),"Jakarta / DKI Jakarta");
 assert.equal(questionSchema.safeParse({...base,questionType:"SHORT_ANSWER",correctAnswer:"Jakarta | jakarta"}).success,false);
});
test("snapshot lama tetap dapat dinilai; skor campuran tanpa parsial",()=>{
 const old={id:"1",content:"Soal lama",imageUrl:null,correctAnswer:"A",explanation:null,options:[{label:"A",content:"Benar"},{label:"B",content:"Salah"}]};
 const snapshot=snapshotSchema.parse({title:"Latihan",slug:"test",type:"PRACTICE",passingScore:70,questions:[old,{...old,id:"2",questionType:"MULTIPLE_CHOICE",correctAnswer:"A,B"},{...old,id:"3",questionType:"SHORT_ANSWER",options:[],correctAnswer:"15 | lima belas"}]});
 assert.equal(snapshot.questions[0].questionType,"SINGLE_CHOICE");
 const result=scoreAnswers(snapshot,new Map([["1","A"],["2","B,A"],["3"," LIMA BELAS "]]));assert.equal(result.score,100);
 assert.equal(scoreAnswers(snapshot,new Map([["2","A"]])).correctCount,0);
});
test("60 soal tambahan mencakup empat jenjang, seluruh tipe dan validasi editor",()=>{
 const units=new Set(mixedBank.map(u=>u.key));assert.equal(units.size,15);
 const questions=mixedBank.flatMap(u=>u.questions);assert.equal(questions.length,60);
 assert.deepEqual(new Set(questions.map(q=>q.questionType)),new Set(questionTypes));
 for(const unit of mixedBank)for(const q of unit.questions){
  const parsed=questionSchema.parse({...base,optionA:undefined,optionB:undefined,optionC:undefined,optionD:undefined,...q,...Object.fromEntries(q.options.map((v,i)=>["option"+String.fromCharCode(65+i),v]))});
  const normalized=questionKey(parsed);assert.ok(normalized);
  assert.ok(isCorrectAnswer({...parsed,options:questionOptions(parsed),correctAnswer:normalized},parsed.questionType==="SHORT_ANSWER"?normalized.split("|")[0]:normalized));
 }
});

test("form soal baru valid tanpa kode yang diinput manual",()=>{
 const data={...base};delete (data as Partial<typeof base>).code;
 assert.equal(questionSchema.safeParse(data).success,true);
});

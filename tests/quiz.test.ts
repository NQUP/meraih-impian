import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreAnswers,isExpired,type QuizSnapshot } from "../lib/quiz";
const snapshot:QuizSnapshot={title:"Latihan",slug:"latihan",passingScore:70,type:"TRYOUT",questions:[
 {id:"1",content:"Pertanyaan pertama",imageUrl:null,questionType:"SINGLE_CHOICE",correctAnswer:"A",explanation:"",options:[{label:"A",content:"Benar"},{label:"B",content:"Salah"}]},
 {id:"2",content:"Pertanyaan kedua",imageUrl:null,questionType:"SINGLE_CHOICE",correctAnswer:"B",explanation:"",options:[{label:"A",content:"Salah"},{label:"B",content:"Benar"}]},
]};
test("penilaian memakai snapshot, mengabaikan soal asing dan pilihan tidak valid",()=>{
 const r=scoreAnswers(snapshot,new Map([["1","A"],["2","Z"],["3","A"]]));
 assert.equal(r.score,50);assert.equal(r.correctCount,1);assert.equal(r.rows[1].selectedLabel,null);
});
test("paket tanpa soal tidak menghasilkan NaN",()=>assert.equal(scoreAnswers({...snapshot,questions:[]},new Map()).score,0));
test("batas waktu menggunakan timestamp absolut, latihan bebas tidak kedaluwarsa",()=>{
 const expires=new Date(1000);
 assert.equal(isExpired(expires,999),false);assert.equal(isExpired(expires,1000),true);assert.equal(isExpired(null,99999),false);
});

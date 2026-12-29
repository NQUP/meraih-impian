import assert from "node:assert/strict";
import test from "node:test";
import { starterLessons } from "../prisma/content/starter-learning";

test("materi awal mencakup seluruh 15 kombinasi jenjang/kelas dengan kode unik",()=>{
  const grades=new Set(starterLessons.map(m=>m.level+"-"+m.grade));
  for(const [level,classes] of Object.entries({SD:[1,2,3,4,5,6],SMP:[7,8,9],SMA:[10,11,12],SMK:[10,11,12]})){
    for(const grade of classes)assert.ok(grades.has(level+"-"+grade));
  }
  assert.equal(new Set(starterLessons.map(m=>m.key)).size,starterLessons.length);
  assert.ok(new Set(starterLessons.map(m=>m.subject)).size>=6);
});

test("setiap materi memiliki penjelasan dan contoh, soal memiliki empat opsi unik",()=>{
  for(const m of starterLessons){
    assert.ok(m.summary.length>=10&&m.summary.length<=500);
    assert.ok(m.content.length>=30&&m.example.length>=10);
    assert.equal(m.questions.length,3);
    for(const [prompt,answer,distractors,explanation] of m.questions){
      assert.ok(prompt.length>=10&&explanation.length>=3);
      assert.equal(new Set([answer,...distractors]).size,4);
    }
  }
});

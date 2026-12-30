import { test } from "node:test";
import assert from "node:assert/strict";
import writeExcelFile from "write-excel-file/node";
import { readRows } from "../lib/workbook";
import { questionHeaders,automaticQuestionHeaders } from "../lib/csv";
test("Excel template round-trips as text and numbers",async()=>{
 const bytes=await writeExcelFile([[...questionHeaders],["TST-001","Berapa hasil 1+2?","1","2","3","4","C","1+2=3.",1,1,""]]).toArrayBuffer();
 const rows=await readRows(new File([bytes],"test.xlsx"));
 assert.deepEqual(rows[0],[...questionHeaders]);
 assert.equal(rows[1][8],"1");
 assert.equal(rows[1][6],"C");
});
test("Invalid ZIP and unsupported extension rejected",async()=>{
 await assert.rejects(readRows(new File(["invalid"],"test.xlsx")));
 await assert.rejects(readRows(new File(["test"],"test.xls")));
});

test("Downloadable question templates round-trip in both formats",async()=>{
 const {questionTemplateResponse}=await import("../lib/question-template");
 for(const format of ["xlsx","csv"]){
  const response=await questionTemplateResponse(format);
  assert.match(response.headers.get("content-disposition")??"",new RegExp(`\\.${format}"$`));
  const rows=await readRows(new File([await response.arrayBuffer()],`template.${format}`));
  assert.deepEqual(rows[0],[...automaticQuestionHeaders]);
  assert.equal(rows[1][0],"Berapa hasil 2 + 3?");
  assert.equal(rows[1][5],"C");
 }
});

test("template XLSX lama tetap dibaca tanpa kolom baru",async()=>{
 const {legacyQuestionHeaders}=await import("../lib/csv");
 const bytes=await writeExcelFile([[...legacyQuestionHeaders],["OLD-001","Pertanyaan lama","1","2","3","4","A","Pembahasan",1,"",""]]).toArrayBuffer();
 const rows=await readRows(new File([bytes],"old.xlsx"));
 assert.deepEqual(rows[0],[...legacyQuestionHeaders]);assert.equal(rows[1].length,legacyQuestionHeaders.length);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv,csvCell } from "../lib/csv";
test("CSV mendukung BOM, kutip, koma, newline dan CRLF",()=>{
 assert.deepEqual(parseCsv('\uFEFFcode,content\r\nA,"Halo, ""dunia""\nbaris"\r\n'),[["code","content"],["A",'Halo, "dunia"\nbaris']]);
});
test("kutip yang tidak seimbang ditolak",()=>assert.throws(()=>parseCsv('a,"b')));
test("formula spreadsheet dinetralkan saat export",()=>assert.equal(csvCell("=1+1"),'"\'=1+1"'));

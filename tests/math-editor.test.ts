import test from "node:test";
import assert from "node:assert/strict";
import {mathDocument,mathDocumentText,mathValueError} from "../lib/math-editor-document";
const examples=[
 "", "Soal biasa", "Baris pertama\n\nBaris kedua\n",
 String.raw`Hitung \(\frac{1}{2}\) ditambah \(x^2\).`,
 String.raw`\[\sum_{i=1}^n i\]\(\sqrt{x}\)`,
 "Teks <script>alert(1)</script> Rp $5",
 "Sebelum \\[\\frac{1}{\n2}\\]\nSesudah"
];
test("visual document round trips plain text, legacy inline and display math",()=>{
 for(const value of examples)assert.equal(mathDocumentText(mathDocument(value)),value);
});
test("visual document creates editable and separate math atoms",()=>{
 const doc=mathDocument(String.raw`Hitung \(\frac{1}{2}\) dan \[x^2\]`);
 const math=doc.content![0].content!.filter(n=>n.type==="inlineMath");
 assert.deepEqual(math.map(n=>n.attrs),[{latex:String.raw`\frac{1}{2}`,display:false},{latex:"x^2",display:true}]);
});
test("validation rejects missing, incomplete or unsupported expressions; preserves legacy",()=>{
 const params={label:"Soal",required:true,min:3,max:1000};
 for(const input of ["", "  ", "a", "Teks \\(\\)", String.raw`Teks \(\frac{\placeholder{}}{2}\)`,String.raw`Teks \(\href{https://example.com}{x}\)`,String.raw`Teks \(\frac{1}\)`])assert.ok(mathValueError(input,params),input);
 assert.equal(mathValueError(String.raw`Teks \(\frac{1}{2}\)`,params),null);
 const old=String.raw`Teks \(\unsupportedlegacy{x}\)`;
 assert.equal(mathValueError(old+" baru",{...params,original:old}),null);
 assert.equal(mathValueError("",{label:"Opsi E",required:false}),null);
});

test("Excel keeps legacy mathematical notation without rewriting question or choices",async()=>{
 const {default:writeExcelFile}=await import("write-excel-file/node");
 const {readRows}=await import("../lib/workbook");
 const question=String.raw`Hitung \(\frac{1}{2}\) dan \[\sqrt{9}\]`;
 const option=String.raw`\(\pi\)`;
 const bytes=await writeExcelFile([["content","optionA"],[question,option]]).toArrayBuffer();
 const rows=await readRows(new File([bytes],"math.xlsx"));
 assert.equal(mathDocumentText(mathDocument(rows[1][0])),question);
 assert.equal(mathDocumentText(mathDocument(rows[1][1])),option);
});

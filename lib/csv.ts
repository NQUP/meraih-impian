// RFC 4180-style quoted fields, including escaped quotes and embedded newlines.
export function parseCsv(text:string):string[][] {
  const input=text.replace(/^\uFEFF/,"");
  const rows:string[][]=[];let row:string[]=[];let field="";let quoted=false;let closed=false;
  for(let i=0;i<input.length;i++){
    const ch=input[i];
    if(quoted){
      if(ch==='"'){if(input[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}
      else field+=ch;
    }else if(ch===","||ch==="\n"||ch==="\r"){
      row.push(field);field="";closed=false;
      if(ch!==","){if(ch==="\r"&&input[i+1]==="\n")i++;if(row.some(v=>v.trim()))rows.push(row);row=[];}
    }else if(ch==='"'){
      if(field||closed)throw new Error("Kutip CSV tidak valid.");
      quoted=true;
    }else{
      if(closed)throw new Error("Karakter setelah kutip CSV tidak valid.");
      field+=ch;
    }
  }
  if(quoted)throw new Error("Kutip CSV belum ditutup.");
  row.push(field);if(row.some(v=>v.trim()))rows.push(row);
  return rows;
}
export const legacyQuestionHeaders=["code","content","optionA","optionB","optionC","optionD","correctAnswer","explanation","difficulty","semester","curriculum"] as const;
export const questionHeaders=[...legacyQuestionHeaders,"questionType","optionE"] as const;
export const automaticQuestionHeaders=questionHeaders.filter(h=>h!=="code");
export function csvCell(value:unknown){
  let s=String(value??"");
  if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
}

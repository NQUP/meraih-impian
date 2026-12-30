"use client";
import {VisualMathEditor} from "./visual-math-editor";
import { useState } from "react";
import { optionLabels,questionTypeLabels,questionTypes,type QuestionType } from "@/lib/question-types";

export function QuestionAnswerFields({initialType="SINGLE_CHOICE",initialKey="A",initialOptions=[]}:{initialType?:QuestionType;initialKey?:string;initialOptions?:{label:string;content:string}[]}){
 const [type,setType]=useState(initialType);
 const [key,setKey]=useState(initialKey);
 const [options,setOptions]=useState(()=>Object.fromEntries(initialOptions.map(o=>[o.label,o.content])));
 const choices=optionLabels.filter(l=>l!=="E"||options.E?.trim());
 const selected=key.split(",");
 function switchType(value:QuestionType){setType(value);setKey(value==="SHORT_ANSWER"||value==="MULTIPLE_CHOICE"?"":"A");}
 return <div className="field-wide space-y-3">
  <label className="block"><span className="form-label">Tipe soal</span><select className="form-select" name="questionType" value={type} onChange={e=>switchType(e.target.value as QuestionType)}>{questionTypes.map(t=><option value={t} key={t}>{questionTypeLabels[t]}</option>)}</select></label>
  {type==="SHORT_ANSWER"?<label className="block"><span className="form-label">Jawaban yang diterima</span><textarea rows={2} name="correctAnswer" className="form-control" value={key} onChange={e=>setKey(e.target.value)} maxLength={1012} required aria-describedby="short-key-help"/><small id="short-key-help" className="text-slate-500">Pisahkan alternatif dengan | (contoh: Jakarta | DKI Jakarta atau 1/2 | 0,5). Maksimal 5 jawaban, 200 karakter per alternatif. Huruf besar/kecil tidak dibedakan.</small></label>:<>
   {type!=="TRUE_FALSE"&&<div className="grid gap-3 sm:grid-cols-2">{optionLabels.map(l=><VisualMathEditor key={l} name={"option"+l} label={"Opsi "+l+(l==="E"?" (opsional)":"")} value={options[l]??""} required={l!=="E"} maxLength={4000} compact onChange={value=>{setOptions(o=>({...o,[l]:value}));if(l==="E"&&!value.trim())setKey(k=>type==="MULTIPLE_CHOICE"?k.split(",").filter(v=>v!=="E").join(","):k==="E"?"A":k);}}/>)}</div>}
   {type==="MULTIPLE_CHOICE"?<fieldset><legend className="form-label text-sm">Kunci jawaban (minimal dua)</legend><input type="hidden" name="correctAnswer" value={key}/><div className="flex flex-wrap gap-3">{choices.map(l=><label key={l} className="flex items-center gap-2"><input type="checkbox" className="form-check-input" checked={selected.includes(l)} onChange={e=>setKey(k=>e.target.checked?[...k.split(",").filter(Boolean),l].sort().join(","):k.split(",").filter(v=>v!==l).join(","))}/>Opsi {l}</label>)}</div></fieldset>:<label className="block"><span className="form-label">Kunci jawaban</span><select name="correctAnswer" className="form-select" value={key} onChange={e=>setKey(e.target.value)} required>{(type==="TRUE_FALSE"?["A","B"]:choices).map(l=><option key={l} value={l}>{type==="TRUE_FALSE"?(l==="A"?"Benar":"Salah"):"Opsi "+l}</option>)}</select></label>}
  </>}
 </div>;
}

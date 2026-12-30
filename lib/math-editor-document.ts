import type {JSONContent} from "@tiptap/core";
import katex from "katex";

// The database and Excel continue using ordinary text plus \(...\) / \[...\].
export function mathDocument(value:string):JSONContent{
 const paragraphs:JSONContent[]=[{type:"paragraph",content:[]}];
 for(const part of value.replace(/\r\n/g,"\n").split(/(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g)){
  if(!part)continue;
  const display=part.startsWith("\\[")&&part.endsWith("\\]");
  if(display||(part.startsWith("\\(")&&part.endsWith("\\)"))){
   paragraphs.at(-1)!.content!.push({type:"inlineMath",attrs:{latex:part.slice(2,-2),display}});
  }else{
   part.split("\n").forEach((line,i)=>{
    if(i)paragraphs.push({type:"paragraph",content:[]});
    if(line)paragraphs.at(-1)!.content!.push({type:"text",text:line});
   });
  }
 }
 return {type:"doc",content:paragraphs};
}
export function mathDocumentText(node:JSONContent):string{
 switch(node.type){
  case "text":return node.text??"";
  case "inlineMath":return node.attrs?.display?"\\["+node.attrs.latex+"\\]":"\\("+node.attrs?.latex+"\\)";
  case "hardBreak":return "\n";
  default:return (node.content??[]).map(mathDocumentText).join(node.type==="doc"?"\n":"");
 }
}

// Never execute links, external resources or HTML from imported expressions in the editor.
export function unsafeMath(latex:string){
 return /\\(?:href|url|includegraphics|html\w*|class|cssId|style|unicode|def|gdef|edef|xdef|newcommand|renewcommand|require)\b/i.test(latex);
}
export function mathValueError(value:string,{label,required,min,max,original}:{label:string;required:boolean;min?:number;max?:number;original?:string}):string|null{
 const trimmed=value.trim();
 if(!trimmed)return required?label+" wajib diisi.":null;
 if(min&&trimmed.length<min)return label+" minimal "+min+" karakter.";
 if(max&&trimmed.length>max)return label+" maksimal "+max+" karakter.";
 const oldExpressions=new Set(mathDocument(original??"").content?.flatMap(p=>p.content??[]).filter(n=>n.type==="inlineMath").map(n=>String(n.attrs?.latex)));
 for(const node of mathDocument(value).content?.flatMap(p=>p.content??[])??[]){
  if(node.type!=="inlineMath")continue;
  const latex=String(node.attrs?.latex??"");
  if(!latex.trim()||/\\placeholder\b|#\?/.test(latex))return label+": lengkapi atau hapus rumus yang masih kosong.";
  // Preserve previously stored expressions, including legacy notation not supported by KaTeX.
  if(oldExpressions.has(latex))continue;
  if(unsafeMath(latex))return label+": rumus mengandung perintah yang tidak didukung.";
  try{katex.renderToString(latex,{throwOnError:true,trust:false,maxExpand:200,maxSize:10,strict:"error"});}
  catch{return label+": ada rumus yang belum lengkap atau tidak didukung. Periksa kembali rumusnya.";}
 }
 return null;
}

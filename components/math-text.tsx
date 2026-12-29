import katex from "katex";
// Supports inline \(...\) and display \[...\] notation without allowing trusted HTML or URLs.
export function MathText({text}:{text:string}){
 const pieces=text.split(/(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g);
 return <>{pieces.map((part,i)=>{
  const display=part.startsWith("\\[")&&part.endsWith("\\]");
  const inline=part.startsWith("\\(")&&part.endsWith("\\)");
  if(!display&&!inline)return <span key={i}>{part}</span>;
  try{
   const html=katex.renderToString(part.slice(2,-2),{displayMode:display,output:"mathml",trust:false,throwOnError:true,maxExpand:200,maxSize:10,strict:"error"});
   return <span key={i} className={display?"block overflow-x-auto py-2":"inline-block max-w-full align-middle"} dangerouslySetInnerHTML={{__html:html}}/>;
  }catch{return <span key={i}>{part}</span>;}
 })}</>
}

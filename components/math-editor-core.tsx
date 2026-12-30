"use client";
import {useEffect,useRef,useState} from "react";
import {Node, type Editor} from "@tiptap/core";
import {EditorContent,useEditor} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {NodeSelection,TextSelection} from "@tiptap/pm/state";
import {Slice} from "@tiptap/pm/model";
import {MathfieldElement} from "mathlive";
import "mathlive/fonts.css";
import {mathDocument,mathDocumentText,unsafeMath} from "@/lib/math-editor-document";

MathfieldElement.fontsDirectory=null;
MathfieldElement.soundsDirectory=null;

function fieldAt(editor:Editor,pos:number){
 const node=editor.view.nodeDOM(pos);
 return node instanceof HTMLElement?node.querySelector<MathfieldElement>("math-field"):null;
}
function selectedField(editor:Editor){
 const active=document.activeElement;
 if(active instanceof MathfieldElement&&editor.view.dom.contains(active))return active;
 return null;
}

const InlineMath=Node.create({
 name:"inlineMath",group:"inline",inline:true,atom:true,selectable:true,
 addAttributes(){return {latex:{default:""},display:{default:false}};},
 parseHTML(){return [{tag:"span[data-mi-math]",getAttrs:element=>({latex:element.getAttribute("data-latex")??"",display:element.getAttribute("data-display")==="true"})}];},
 renderHTML({node}){return ["span",{"data-mi-math":"","data-latex":node.attrs.latex,"data-display":String(node.attrs.display)}];},
 renderText({node}){return mathDocumentText(node.toJSON());},
 addNodeView(){return ({node:initial,view,getPos})=>{
  let node=initial;
  const dom=document.createElement("span");
  dom.className="mi-math-node";
  dom.contentEditable="false";
  const field=new MathfieldElement();
  field.setAttribute("aria-label","Rumus matematika");
  field.mathVirtualKeyboardPolicy="auto";
  field.popoverPolicy="off";
  field.addEventListener("mount",()=>{
   field.menuItems=[];
   field.keybindings=field.keybindings.filter(binding=>!(Array.isArray(binding.command)&&binding.command[0]==="switchMode"&&binding.command[1]==="latex"));
  });
  dom.append(field);
  function render(){
   dom.classList.toggle("mi-math-display",Boolean(node.attrs.display));
   const safe=!unsafeMath(node.attrs.latex);
   field.setValue(safe?node.attrs.latex:"\\text{Rumus tidak didukung}",{silenceNotifications:true});
   field.readOnly=!safe;
  }
  render();
  function sync(){
   const pos=getPos();
   if(typeof pos!=="number"||field.readOnly)return;
   const latex=field.getValue("latex");
   const current=view.state.doc.nodeAt(pos);
   if(current&&current.attrs.latex!==latex)view.dispatch(view.state.tr.setNodeMarkup(pos,undefined,{...current.attrs,latex}));
  }
  function leave(backward=false){
   const pos=getPos();
   if(typeof pos!=="number")return;
   view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc,pos+(backward?0:node.nodeSize))));
   view.focus();
   window.mathVirtualKeyboard?.hide();
  }
  function keydown(event:KeyboardEvent){
   if(event.key==="Escape"){event.preventDefault();event.stopPropagation();leave();}
   // The visual editor has a symbol toolbar, not a raw LaTeX-entry mode.
   if(event.key==="\\"){event.preventDefault();event.stopPropagation();}
  }
  function moveOut(event:CustomEvent<{direction:string}>){
   event.preventDefault();leave(event.detail.direction==="backward"||event.detail.direction==="upward");
  }
  field.addEventListener("input",sync);
  field.addEventListener("keydown",keydown,true);
  field.addEventListener("move-out",moveOut);
  return {dom,stopEvent:event=>dom.contains(event.target as globalThis.Node),ignoreMutation:()=>true,
   update(next){if(next.type!==node.type)return false;const changed=next.attrs.latex!==node.attrs.latex;node=next;dom.classList.toggle("mi-math-display",Boolean(node.attrs.display));if(changed&&field.getValue("latex")!==node.attrs.latex)render();return true;},
   destroy(){field.removeEventListener("input",sync);field.removeEventListener("keydown",keydown,true);field.removeEventListener("move-out",moveOut);}
  };
 };},
 addKeyboardShortcuts(){return {
  ArrowRight:()=>{const {selection}=this.editor.state;if(!selection.empty)return false;const field=fieldAt(this.editor,selection.from);if(!field)return false;field.focus();field.position=0;return true;},
  ArrowLeft:()=>{const {selection}=this.editor.state;if(!selection.empty)return false;const field=fieldAt(this.editor,selection.from-1);if(!field)return false;field.focus();field.position=field.lastOffset;return true;},
  Enter:()=>{const {selection}=this.editor.state;if(!(selection instanceof NodeSelection)||selection.node.type.name!=="inlineMath")return false;fieldAt(this.editor,selection.from)?.focus();return true;}
 };},
});

const symbols=[
 ["Pecahan","a⁄b","\\frac{#?}{#?}"],["Pangkat","xⁿ","#?^{#?}"],["Akar","√","\\sqrt{#?}"],["Indeks","xₙ","#?_{#?}"],
 ["Integral","∫","\\int_{#?}^{#?}#?"],["Sigma","∑","\\sum_{#?}^{#?}#?"],["Pi","π","\\pi"],
 ["Tambah atau kurang","±","\\pm"],["Kali","×","\\times"],["Bagi","÷","\\div"],["Kurang atau sama dengan","≤","\\le"],["Lebih atau sama dengan","≥","\\ge"],["Tidak sama dengan","≠","\\ne"],["Tak hingga","∞","\\infty"],["Theta","θ","\\theta"],["Derajat","°","^{\\circ}"]
] as const;

export type MathEditorCoreProps={labelId:string;value:string;onChange:(value:string)=>void;onReady:()=>void;compact:boolean};
export function MathEditorCore({labelId,value,onChange,onReady,compact}:MathEditorCoreProps){
 const change=useRef(onChange);
 const [extra,setExtra]=useState(false);
 const [editingFormula,setEditingFormula]=useState(false);
 const activeField=useRef<MathfieldElement|null>(null);
 useEffect(()=>{change.current=onChange;},[onChange]);
 const editor=useEditor({
  immediatelyRender:false,
  extensions:[StarterKit.configure({blockquote:false,bold:false,bulletList:false,code:false,codeBlock:false,heading:false,horizontalRule:false,italic:false,link:false,listItem:false,listKeymap:false,orderedList:false,strike:false,underline:false,trailingNode:false}),InlineMath],
  content:mathDocument(value),
  editorProps:{
   attributes:{role:"textbox","aria-multiline":"true","aria-labelledby":labelId,spellcheck:"false"},
   handlePaste(view,event){
    const text=event.clipboardData?.getData("text/plain");if(!text)return false;
    event.preventDefault();
    const doc=view.state.schema.nodeFromJSON(mathDocument(text));
    view.dispatch(view.state.tr.replaceSelection(new Slice(doc.content,1,1)).scrollIntoView());
    return true;
   },
  },
  onUpdate:({editor})=>change.current(mathDocumentText(editor.getJSON())),
 },[]);
 useEffect(()=>{if(editor){onReady();}},[editor,onReady]);
 useEffect(()=>{
  if(editor&&mathDocumentText(editor.getJSON())!==value)editor.commands.setContent(mathDocument(value),{emitUpdate:false});
 },[editor,value]);
 function insert(template?:string){
  if(!editor)return;
  const field=selectedField(editor)??(activeField.current&&editor.view.dom.contains(activeField.current)?activeField.current:null);
  function apply(target:MathfieldElement){
   if(target.readOnly)return;
   target.focus();
   if(template)target.insert(template,{format:"latex",selectionMode:"placeholder",focus:true});
   target.dispatchEvent(new Event("input",{bubbles:true}));
  }
  if(field){apply(field);return;}
  const {view}=editor;
  const atom=view.state.schema.nodes.inlineMath.create({latex:"",display:false});
  const transaction=view.state.tr.replaceSelectionWith(atom);
  const pos=transaction.selection.from-1;
  view.dispatch(transaction);
  const target=fieldAt(editor,pos);
  if(target){activeField.current=target;apply(target);}
 }
 function exitFormula(remove=false){
  if(!editor)return;
  const field=selectedField(editor)??activeField.current;
  if(!field||!editor.view.dom.contains(field))return;
  const wrap=field.closest(".mi-math-node");
  if(!wrap)return;
  const pos=editor.view.posAtDOM(wrap,0);
  // posAtDOM for an atom's outer element points at the boundary.
  const at=editor.state.doc.nodeAt(pos)?.type.name==="inlineMath"?pos:pos-1;
  if(editor.state.doc.nodeAt(at)?.type.name!=="inlineMath")return;
  if(remove)editor.view.dispatch(editor.state.tr.delete(at,at+1));
  else editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc,at+1)));
  activeField.current=null;setEditingFormula(false);editor.view.focus();
  window.mathVirtualKeyboard?.hide();
 }
 function trackTarget(target:EventTarget|null){
  if(!(target instanceof HTMLElement))return;
  const field=target instanceof MathfieldElement?target:target.closest(".mi-math-node")?.querySelector<MathfieldElement>("math-field");
  if(field){activeField.current=field;setEditingFormula(true);}
  else if(target.closest(".tiptap")){activeField.current=null;setEditingFormula(false);}
 }
 return <div className="mi-math-frame" onFocusCapture={e=>trackTarget(e.target)} onPointerDownCapture={e=>trackTarget(e.target)}>
  <div className="mi-math-toolbar" role="group" aria-label="Sisipkan rumus matematika">
   <button type="button" className="btn btn-outline-secondary btn-sm mi-math-tool" title="Rumus baru" aria-label="Rumus baru" disabled={!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>insert()}>ƒx</button>
   {symbols.slice(0,compact?3:7).map(([label,visual,latex])=><button type="button" className="btn btn-outline-secondary btn-sm mi-math-tool" key={label} title={label} aria-label={label} disabled={!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>insert(latex)}>{visual}</button>)}
   <button type="button" className="btn btn-outline-secondary btn-sm mi-math-tool" aria-label="Simbol lainnya" title="Simbol lainnya" aria-expanded={extra} onMouseDown={e=>e.preventDefault()} onClick={()=>setExtra(v=>!v)}>⋯</button>
   {extra&&<div className="mi-math-extra">{symbols.slice(compact?3:7).map(([label,visual,latex])=><button type="button" className="btn btn-outline-secondary btn-sm mi-math-tool" key={label} title={label} aria-label={label} disabled={!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>insert(latex)}>{visual}</button>)}</div>}
   {editingFormula&&<div className="mi-math-actions"><button type="button" className="btn btn-outline-secondary btn-sm" onMouseDown={e=>e.preventDefault()} onClick={()=>exitFormula(true)}><i className="fa-solid fa-trash-can" aria-hidden="true"/> Hapus rumus</button><button type="button" className="btn btn-outline-primary btn-sm" onMouseDown={e=>e.preventDefault()} onClick={()=>exitFormula()}>Selesai</button></div>}
  </div>
  <EditorContent editor={editor}/>
  {!compact&&<small className="mi-math-help">Ketik teks seperti biasa. Klik rumus untuk mengedit; gunakan Tab atau panah untuk berpindah bagian, Esc untuk kembali ke teks.</small>}
 </div>;
}

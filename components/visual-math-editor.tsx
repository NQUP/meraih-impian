"use client";
import dynamic from "next/dynamic";
import {useCallback,useId,useRef,useState} from "react";
import type {MathEditorCoreProps} from "./math-editor-core";

const MathEditorCore=dynamic<MathEditorCoreProps>(()=>import("./math-editor-core").then(m=>m.MathEditorCore),{
 ssr:false,loading:()=> <div className="mi-math-loading" role="status"><span className="spinner-border spinner-border-sm" aria-hidden="true"/> Memuat editor…</div>
});

export type VisualMathEditorProps={name:string;label:string;initialValue?:string;value?:string;onChange?:(value:string)=>void;required?:boolean;minLength?:number;maxLength?:number;compact?:boolean};
export function VisualMathEditor({name,label,initialValue="",value,onChange,required=false,minLength,maxLength,compact=false}:VisualMathEditorProps){
 const id=useId();
 const [local,setLocal]=useState(initialValue);
 const [loaded,setLoaded]=useState(false);
 const root=useRef<HTMLDivElement>(null);
 const input=useRef<HTMLInputElement>(null);
 const [original]=useState(value??initialValue);
 const current=value??local;
 const change=useCallback((next:string)=>{
  // Keep FormData current even when React is batching state updates.
  if(input.current)input.current.value=next;
  root.current?.removeAttribute("data-visual-math-invalid");
  setLocal(next);onChange?.(next);
 },[onChange]);
 const ready=useCallback(()=>setLoaded(true),[]);
 return <div ref={root} className={"mi-math-editor"+(compact?" mi-math-compact":"")} data-visual-math-editor="" data-visual-math-loaded={loaded?"true":"false"} data-visual-math-label={label} data-visual-math-required={required?"true":"false"} data-visual-math-min={minLength} data-visual-math-max={maxLength}>
  <span className="form-label" id={id}>{label}</span>
  <input type="hidden" ref={input} name={name} value={current} data-visual-math-value="" data-original-value={original}/>
  <MathEditorCore labelId={id} value={current} onChange={change} onReady={ready} compact={compact}/>
 </div>;
}

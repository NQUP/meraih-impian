"use client";
import {MutationForm} from "@/components/mutation-form";
import { useRef } from "react";
import { SubmitButton } from "./submit-button";

export function ConfirmSubmit({action,fields,label,title,description,className="btn btn-outline-danger btn-sm"}:{action:(data:FormData)=>Promise<void>;fields:Record<string,string>;label:string;title:string;description:string;className?:string}){
 const dialog=useRef<HTMLDialogElement>(null);
 return <>
  <button className={className} type="button" onClick={()=>dialog.current?.showModal()}>{label}</button>
  <dialog ref={dialog} className="workspace-confirm-dialog" aria-label={title}>
   <MutationForm action={async data=>{await action(data);dialog.current?.close();}} className="space-y-4">
    {Object.entries(fields).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
    <h2 className="text-lg font-bold">{title}</h2><p className="text-sm text-slate-600 leading-relaxed">{description}</p>
    <div className="flex flex-wrap justify-end gap-2"><button type="button" className="btn btn-outline-secondary" onClick={()=>dialog.current?.close()} autoFocus>Batal</button><SubmitButton className="btn btn-danger">{label}</SubmitButton></div>
   </MutationForm>
  </dialog>
 </>;
}

"use client";
import {MutationForm,MutationPendingContext} from "@/components/mutation-form";
import {useContext,useRef,useState} from "react";
import {centerAlert} from "@/lib/alerts";
import {PendingLabel} from "./loading-indicator";

function ConfirmButton({label,title,description,className}:{label:string;title:string;description:string;className:string}){
 const pending=useContext(MutationPendingContext);
 const [confirming,setConfirming]=useState(false);
 const gate=useRef(false);
 async function confirm(form:HTMLFormElement|null){
  if(!form||pending||gate.current)return;
  gate.current=true;setConfirming(true);
  try{
   const danger=className.includes("danger");
   const result=await centerAlert({icon:"warning",title,text:description,confirmButtonText:label,showCancelButton:true,focusCancel:true,customClass:{confirmButton:"btn "+(danger?"btn-danger":"btn-primary")+" mx-1",cancelButton:"btn btn-outline-secondary mx-1"}});
   if(result.isConfirmed&&form.isConnected)form.requestSubmit();
  }finally{gate.current=false;setConfirming(false);}
 }
 return <button className={className} type="button" disabled={pending||confirming} aria-busy={pending} onClick={e=>void confirm(e.currentTarget.form)}><PendingLabel pending={pending} pendingText="Memproses…">{label}</PendingLabel></button>;
}
export function ConfirmSubmit({action,fields,label,title,description,className="btn btn-outline-danger btn-sm"}:{action:(data:FormData)=>Promise<void>;fields:Record<string,string>;label:string;title:string;description:string;className?:string}){
 return <MutationForm action={action} className="inline-block">
  {Object.entries(fields).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
  <ConfirmButton label={label} title={title} description={description} className={className}/>
 </MutationForm>;
}

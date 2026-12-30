"use client";

import {createContext,useCallback,useEffect,useRef,useState,type SubmitEvent,type ComponentPropsWithRef} from "react";
import {useFormStatus} from "react-dom";
import {createSubmissionGate} from "@/lib/submission-gate";

export const MutationPendingContext=createContext(false);

// Observe React's actual Server Action lifecycle, including validation failures.
// A redirect unmounts the form; a handled error/success unlocks it for another submit.
function FormCompletion({onSettled}:{onSettled:()=>void}){
 const {pending}=useFormStatus();
 const observed=useRef(false);
 useEffect(()=>{
  if(pending)observed.current=true;
  else if(observed.current){observed.current=false;onSettled();}
 },[pending,onSettled]);
 return null;
}

type Props=Omit<ComponentPropsWithRef<"form">,"action"> & {action:(data:FormData)=>void|Promise<void>};

export function MutationForm({action,children,onSubmit,ref,...props}:Props){
 const gate=useRef(createSubmissionGate());
 const [locked,setLocked]=useState(false);
 const release=useCallback(()=>{gate.current.release();setLocked(false);},[]);
 function submit(event:SubmitEvent<HTMLFormElement>){
  if(gate.current.isLocked()){event.preventDefault();return;}
  // Keep any existing validation (e.g. import must be previewed first).
  onSubmit?.(event);
  if(event.defaultPrevented)return;
  if(!gate.current.acquire()){event.preventDefault();return;}
  setLocked(true);
 }
 // Keep the original action on the form so React/Next retains progressive enhancement.
 return <MutationPendingContext.Provider value={locked}>
  <form {...props} ref={ref} action={action} onSubmit={submit} aria-busy={locked}>
   {children}<FormCompletion onSettled={release}/>
  </form>
 </MutationPendingContext.Provider>;
}

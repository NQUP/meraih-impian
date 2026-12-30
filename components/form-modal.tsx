"use client";

import {useEffect,useId,useRef,useState,type FormEvent,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {centerAlert,errorAlert,successAlert} from "@/lib/alerts";
import {createSubmissionGate} from "@/lib/submission-gate";
import {formFingerprint,type ModalResult} from "@/lib/modal-result";
import {PendingLabel} from "./loading-indicator";

type Props={
 title:string;trigger:ReactNode;triggerClassName?:string;submitLabel?:string;pendingLabel?:string;
 action:(data:FormData)=>Promise<ModalResult>;children:ReactNode;size?:"default"|"large";
 initialOpen?:boolean;legacyQuery?:string;disabled?:boolean;
};

// Bootstrap's visual modal components + the native dialog focus trap/top layer.
// The contents are mounted only while open, so closing discards the draft.
export function FormModal({title,trigger,triggerClassName="btn btn-primary btn-sm",submitLabel="Simpan",pendingLabel="Menyimpan…",action,children,size="default",initialOpen=false,legacyQuery,disabled=false}:Props){
 const [open,setOpen]=useState(initialOpen);
 const [pending,setPending]=useState(false);
 const [error,setError]=useState("");
 const [legacyParam]=useState(legacyQuery);
 const dialog=useRef<HTMLDialogElement>(null),form=useRef<HTMLFormElement>(null),triggerRef=useRef<HTMLButtonElement>(null);
 const original=useRef(""),gate=useRef(createSubmissionGate()),confirming=useRef(false),outsidePointer=useRef(false);
 const titleId=useId(),router=useRouter();
 const closing=useRef(false);

 useEffect(()=>{
  if(!open)return;
  const node=dialog.current,formNode=form.current;
  if(!node||!formNode)return;
  original.current=formFingerprint(new FormData(formNode));
  if(!node.open)node.showModal();
  formNode.querySelector<HTMLElement>('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])')?.focus({preventScroll:true});
  const trap=(event:KeyboardEvent)=>{
   if(event.key!=="Tab"||node.querySelector(".swal2-container"))return;
   const focusable=[...formNode.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]')].filter(el=>!el.matches(":disabled")&&el.getClientRects().length>0);
   if(!focusable.length){event.preventDefault();return;}
   const first=focusable[0],last=focusable.at(-1)!;
   if(!node.contains(document.activeElement)||(event.shiftKey&&document.activeElement===first)||(!event.shiftKey&&document.activeElement===last)){
    event.preventDefault();(event.shiftKey?last:first).focus();
   }
  };
  document.addEventListener("keydown",trap,true);
  // Lock the background without interfering with SweetAlert's own scroll lock.
  const html=document.documentElement;
  const oldOverflow=html.style.overflow;
  html.style.overflow="hidden";
  if(legacyParam){
   const url=new URL(window.location.href);
   if(url.searchParams.has(legacyParam)){url.searchParams.delete(legacyParam);window.history.replaceState(null,"",url.pathname+url.search+url.hash);}
  }
  return ()=>{document.removeEventListener("keydown",trap,true);html.style.overflow=oldOverflow;if(node.open)node.close();};
 },[open,legacyParam]);

 async function close(){
  if(closing.current)return;
  closing.current=true;
  const node=dialog.current;
  if(node?.open&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
   const animation=node.querySelector(".modal-dialog")?.animate([{opacity:1,transform:"none"},{opacity:0,transform:"translateY(-6px) scale(.99)"}],{duration:120,easing:"ease-in",fill:"forwards"});
   if(animation)await animation.finished.catch(()=>{});
  }
  node?.close();setOpen(false);setError("");closing.current=false;
  if(triggerRef.current?.isConnected)triggerRef.current.focus({preventScroll:true});
 }

 function restoreFocus(){
  requestAnimationFrame(()=>{
   if(dialog.current?.open&&!dialog.current.contains(document.activeElement))form.current?.querySelector<HTMLElement>('input:not([type="hidden"]):not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)')?.focus({preventScroll:true});
  });
 }

 async function dismiss(){
  if(gate.current.isLocked()||confirming.current||closing.current)return;
  const dirty=form.current&&formFingerprint(new FormData(form.current))!==original.current;
  if(dirty){
   confirming.current=true;
   try{
    const choice=await centerAlert({icon:"warning",title:"Buang perubahan?",text:"Perubahan yang belum disimpan akan hilang.",showCancelButton:true,confirmButtonText:"Buang perubahan",cancelButtonText:"Lanjut mengisi",focusCancel:true});
    if(!choice.isConfirmed){restoreFocus();return;}
   }finally{confirming.current=false;}
  }
  await close();
 }

 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(confirming.current||closing.current||!gate.current.acquire())return;
  const data=new FormData(event.currentTarget);
  setPending(true);setError("");
  try{
   const result=await action(data);
   if(result.ok){
    await close();
    router.refresh();
    void successAlert(result.message);
   }else{
    setError(result.error);
    await errorAlert(result.error);
   }
  }catch{
   const message="Penyimpanan tidak dapat dikonfirmasi. Periksa koneksi dan data sebelum mencoba kembali.";
   setError(message);await errorAlert(message);
  }finally{
   gate.current.release();setPending(false);restoreFocus();
  }
 }

 return <>
  <button ref={triggerRef} type="button" className={triggerClassName} disabled={disabled} aria-haspopup="dialog" aria-expanded={open} onClick={()=>{setError("");setOpen(true);}}>{trigger}</button>
  {open&&<dialog ref={dialog} className="modal mi-form-dialog" aria-labelledby={titleId} onCancel={e=>{e.preventDefault();void dismiss();}}
   onPointerDown={e=>{outsidePointer.current=e.target===e.currentTarget;}}
   onClick={e=>{if(outsidePointer.current&&e.target===e.currentTarget)void dismiss();}}>
   <div className={"modal-dialog modal-dialog-centered modal-dialog-scrollable"+(size==="large"?" modal-lg":"")}>
    <form ref={form} className="modal-content" onSubmit={e=>void submit(e)} aria-busy={pending}>
     <div className="modal-header"><h2 className="modal-title fs-5" id={titleId}>{title}</h2><button type="button" className="btn-close" aria-label="Tutup dialog" disabled={pending} onClick={()=>void dismiss()}/></div>
     <div className="modal-body">
      {error&&<p className="alert alert-danger mb-3" role="alert">{error}</p>}
      <fieldset className="mi-modal-fields" disabled={pending}>{children}</fieldset>
     </div>
     <div className="modal-footer"><button type="button" className="btn btn-outline-secondary" disabled={pending} onClick={()=>void dismiss()}>Batal</button><button type="submit" className="btn btn-primary" disabled={pending} aria-busy={pending}><PendingLabel pending={pending} pendingText={pendingLabel}>{submitLabel}</PendingLabel></button></div>
    </form>
   </div>
  </dialog>}
 </>;
}

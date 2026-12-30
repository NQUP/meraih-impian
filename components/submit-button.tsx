"use client";
import {useContext,type ReactNode} from "react";
import {useFormStatus} from "react-dom";
import {FilterPendingContext} from "./filter-form";
import {MutationPendingContext} from "./mutation-form";
import {PendingLabel,Spinner} from "./loading-indicator";

export function SubmitButton({children,pendingText="Menyimpan…",className="btn btn-primary",disabled=false,keepContent=false}:{children:ReactNode;pendingText?:string;className?:string;disabled?:boolean;keepContent?:boolean}){
 const status=useFormStatus();
 const filterPending=useContext(FilterPendingContext);
 const mutationPending=useContext(MutationPendingContext);
 const pending=status.pending||filterPending||mutationPending;
 return <button type="submit" className={className} disabled={pending||disabled} aria-disabled={pending||disabled} aria-busy={pending}>{keepContent?<>{children}{pending&&<Spinner className="ms-2"/>}</>:<PendingLabel pending={pending} pendingText={pendingText}>{children}</PendingLabel>}</button>;
}

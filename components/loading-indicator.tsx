import type {ReactNode} from "react";

export function Spinner({className=""}:{className?:string}){
 return <span className={"spinner-border spinner-border-sm mi-spinner "+className} aria-hidden="true"/>;
}

export function PendingLabel({pending,children,pendingText="Memproses…"}:{pending:boolean;children:ReactNode;pendingText?:ReactNode}){
 return pending?<><Spinner/> {pendingText}</>:children;
}

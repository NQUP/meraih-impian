"use client";
import {PendingLabel} from "@/components/loading-indicator";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function QuizFavoriteButton({quizId,initiallyFavorite=false}:{quizId:string;initiallyFavorite?:boolean}){
 const [favorite,setFavorite]=useState(initiallyFavorite),[busy,setBusy]=useState(false),[error,setError]=useState(false);const router=useRouter();
 async function toggle(){setBusy(true);setError(false);try{const r=await fetch("/api/quiz-favorites",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({quizId,favorite:!favorite})});if(!r.ok)throw new Error();setFavorite(!favorite);router.refresh();}catch{setError(true);}finally{setBusy(false);}}
 return <span><button type="button" aria-pressed={favorite} disabled={busy} aria-busy={busy} onClick={()=>void toggle()} className="btn btn-outline-primary btn-sm"><PendingLabel pending={busy} pendingText="Memproses…">{favorite?"★ Paket tersimpan":"☆ Simpan paket"}</PendingLabel></button>{error&&<span role="alert" className="text-xs text-red-700 block">Gagal, coba lagi.</span>}</span>
}

"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function QuizFavoriteButton({quizId,initiallyFavorite=false}:{quizId:string;initiallyFavorite?:boolean}){
 const [favorite,setFavorite]=useState(initiallyFavorite),[busy,setBusy]=useState(false),[error,setError]=useState(false);const router=useRouter();
 async function toggle(){setBusy(true);setError(false);try{const r=await fetch("/api/quiz-favorites",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({quizId,favorite:!favorite})});if(!r.ok)throw new Error();setFavorite(!favorite);router.refresh();}catch{setError(true);}finally{setBusy(false);}}
 return <span><button type="button" aria-pressed={favorite} disabled={busy} onClick={()=>void toggle()} className="rounded-lg px-3 py-2 text-sm text-indigo-700 font-semibold bg-indigo-50 disabled:opacity-50">{favorite?"★ Paket tersimpan":"☆ Simpan paket"}</button>{error&&<span role="alert" className="text-xs text-red-700 block">Gagal, coba lagi.</span>}</span>
}

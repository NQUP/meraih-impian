"use client";
import {useEffect,useRef} from "react";
import {usePathname,useSearchParams} from "next/navigation";
import {errorAlert,successAlert} from "@/lib/alerts";

// Only actual server responses trigger alerts, never a timer or a pending state.
export function ActionErrorAlert({state}:{state:{error:string}}){
 useEffect(()=>{if(state.error)void errorAlert(state.error);},[state]);
 return null;
}
export function FlashAlerts(){
 const pathname=usePathname(),params=useSearchParams();
 const last=useRef("");
 useEffect(()=>{
  const error=params.get("error"),message=params.get("message"),success=params.get("success"),report=params.get("report");
  let content=error||message,failed=Boolean(error);
  if(!content&&success){
   content=pathname.endsWith("/impor")?`${success} soal berhasil diimpor.`:pathname==="/admin/pengaturan"?"Pengaturan berhasil disimpan.":pathname==="/verifikasi-email"?"Email berhasil diverifikasi.":"Data berhasil disimpan.";
  }
  if(!content&&report){content=report;failed=!report.startsWith("Laporan tercatat");}
  if(!content){last.current="";return;}
  if(error==="1")content="Permintaan tidak valid atau sudah kedaluwarsa.";
  const key=pathname+"?"+params.toString();
  if(last.current===key)return;
  last.current=key;
  void (failed?errorAlert(content):successAlert(content));
  // Remove only the flash parameter so an identical later response can show again.
  // Keep pagination, filters, edit IDs and the anchor intact.
  const url=new URL(window.location.href);
  for(const key of ["error","message","success","report"])url.searchParams.delete(key);
  window.history.replaceState(null,"",url.pathname+url.search+url.hash);
 },[pathname,params]);
 return null;
}

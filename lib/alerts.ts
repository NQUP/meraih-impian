"use client";
import Swal,{type SweetAlertOptions} from "sweetalert2";

export function centerAlert(options:SweetAlertOptions){
 const dark=typeof document!=="undefined"&&Boolean(document.querySelector('[data-workspace-theme="dark"]'));
 return Swal.fire({
  position:"center",toast:false,buttonsStyling:false,theme:dark?"dark":"light",
  confirmButtonText:"OK",cancelButtonText:"Batal",
  customClass:{confirmButton:"btn btn-primary mx-1",cancelButton:"btn btn-outline-secondary mx-1",popup:"mi-alert-popup"},
  ...options
 });
}
export function successAlert(text:string){return centerAlert({icon:"success",title:"Berhasil",text});}
export function errorAlert(text:string){return centerAlert({icon:"error",title:"Belum berhasil",text});}

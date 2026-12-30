// Server Actions used by modal forms report errors without navigating or clearing the draft.
export type ModalResult={ok:true;message:string}|{ok:false;error:string};
export const modalSuccess=(message:string):ModalResult=>({ok:true,message});
export const modalFailure=(error:string):ModalResult=>({ok:false,error});

// Compare actual successful form controls, including dynamic hidden fields.
// Unnamed search inputs and server action metadata are not part of the draft.
export function formFingerprint(data:FormData):string{
 return JSON.stringify([...data.entries()].filter(([name])=>!name.startsWith("$ACTION_")).map(([name,value])=>[name,typeof value==="string"?value:[value.name,value.size,value.type,value.lastModified]]));
}

const fields=["educationLevelId","classId","subjectId","topicId","difficulty","semester","curriculum","content","optionA","optionB","optionC","optionD","optionE","questionType","correctAnswer","explanation","status","imageUrl","removeImage"] as const;
type Field=typeof fields[number];
export type DraftValues=Partial<Record<Field,string>>;
export function captureQuestionDraft(form:FormData):DraftValues{
 const data:DraftValues={};for(const key of fields){const value=form.get(key);if(typeof value==="string")data[key]=value;}
 return data;
}
export function draftKey(role:string,userId:string,id?:string,version?:string){return "mi-question-draft:"+role+":"+userId+":"+(id??"new")+":"+(version??"");}
export function readQuestionDraft(raw:string|null,now:number):DraftValues|null{
 try{
  const v=JSON.parse(raw??"null");if(!v||typeof v.at!=="number"||v.at>now||now-v.at>24*3600000||!v.data||typeof v.data!=="object")return null;
  const result:DraftValues={};
  for(const k of fields)if(typeof v.data[k]==="string"&&v.data[k].length<=30000)result[k]=v.data[k];
  return Object.keys(result).length?result:null;
 }catch{return null;}
}

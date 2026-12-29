// All administrator datetime-local fields use WIB (UTC+07:00).
export function parseWibDate(value?:string):Date|null {
  if(!value||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return null;
  const d=new Date(value+":00+07:00");
  if(!Number.isFinite(d.getTime())||formatWibDate(d)!==value)return null;
  return d;
}
export function formatWibDate(date?:Date|null):string {
  return date?new Date(date.getTime()+7*3600000).toISOString().slice(0,16):"";
}
type Schedule={startsAt:Date|null;endsAt:Date|null;durationMinutes:number};
export function tryoutWindowError(quiz:Pick<Schedule,"startsAt"|"endsAt">,now:Date):string|null {
  if(quiz.startsAt&&now<quiz.startsAt)return "Tryout belum dimulai.";
  if(quiz.endsAt&&now>=quiz.endsAt)return "Tryout sudah berakhir.";
  return null;
}
export function tryoutDeadline(quiz:Schedule,now:Date):Date {
  const deadline=now.getTime()+quiz.durationMinutes*60000;
  return new Date(Math.min(deadline,quiz.endsAt?.getTime()??Infinity));
}

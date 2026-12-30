import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWibDate,formatWibDate,tryoutDeadline,tryoutWindowError } from "../lib/tryout";
test("WIB datetime-local is stable regardless of host timezone",()=>{
 const date=parseWibDate("2026-12-29T09:00");
 assert.equal(date?.toISOString(),"2026-12-29T02:00:00.000Z");
 assert.equal(formatWibDate(date),"2026-12-29T09:00");
 assert.equal(parseWibDate("2026-02-31T09:00"),null);
 assert.equal(parseWibDate("2026-12-29T25:00"),null);
});
test("schedule and deadline enforce start and end inclusively",()=>{
 const start=new Date("2026-12-29T02:00:00Z"),end=new Date("2026-12-29T03:00:00Z");
 const quiz={startsAt:start,endsAt:end,durationMinutes:30};
 assert.ok(tryoutWindowError(quiz,new Date(start.getTime()-1)));
 assert.equal(tryoutWindowError(quiz,start),null);
 assert.ok(tryoutWindowError(quiz,end));
 assert.equal(tryoutDeadline(quiz,new Date("2026-12-29T02:55:00Z")).getTime(),end.getTime());
});

test("agenda bulanan memakai batas bulan WIB",async()=>{
 const {wibMonth,tryoutStatus}=await import("../lib/tryout");
 const now=new Date("2026-12-31T17:00:00Z");
 const month=wibMonth(undefined,now);
 assert.equal(month.month,"2027-01");assert.equal(month.start.toISOString(),"2026-12-31T17:00:00.000Z");assert.equal(month.previous,"2026-12");
 assert.equal(wibMonth("2026-99",now).month,"2027-01");
 assert.equal(tryoutStatus({startsAt:null,endsAt:now},now),"ENDED");
 assert.equal(tryoutStatus({startsAt:new Date(now.getTime()+1),endsAt:null},now),"UPCOMING");
});

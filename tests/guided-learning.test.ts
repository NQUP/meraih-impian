import {test} from "node:test";
import assert from "node:assert/strict";
import {taskState,safeNotificationPath,pageNumber} from "../lib/guided-learning";
import {reportFilters} from "../lib/report-filters";
import {workspaceRoute,activeWorkspaceLink} from "../lib/workspace-navigation";
test("Task status distinguishes cancelled, expired and completed attempts",()=>{
 const now=new Date("2026-12-30T00:00:00Z"),task={dueAt:new Date("2026-12-31T00:00:00Z"),cancelledAt:null};
 assert.equal(taskState(task,null,now),"pending");
 assert.equal(taskState({...task,dueAt:now},null,now),"overdue");
 assert.equal(taskState({...task,cancelledAt:now},null,now),"cancelled");
 assert.equal(taskState(task,{status:"IN_PROGRESS"},now),"in_progress");
 assert.equal(taskState({...task,dueAt:now},{status:"COMPLETED"},now),"completed");
});
test("Notification destinations are constrained and workspace routes are role-aware",()=>{
 assert.equal(safeNotificationPath("//external.example"),"/notifikasi");
 assert.equal(safeNotificationPath("/guru/soal?edit=bad"),"/notifikasi");
 assert.equal(safeNotificationPath("/guru/soal"),"/guru/soal");
 assert(workspaceRoute("ADMIN","/notifikasi"));
 assert.equal(activeWorkspaceLink("TEACHER","/guru/tugas/abc")?.href,"/guru/tugas");
 assert.equal(activeWorkspaceLink("STUDENT","/tugas/abc")?.href,"/tugas");
 assert(!workspaceRoute("TEACHER","/tugas/abc"));
 assert.equal(pageNumber("-1"),1);
});
test("Report date ranges use inclusive WIB days, invalid dates ignored",()=>{
 const r=reportFilters({from:"2026-12-30",to:"2026-12-30",q:"  guru  ",level:"bad"});
 assert.equal(r.values.level,"");assert.equal(r.values.q,"guru");
 const dates=r.where.completedAt as {gte:Date;lt:Date};
 assert.equal(dates.gte.toISOString(),"2026-12-29T17:00:00.000Z");
 assert.equal(dates.lt.toISOString(),"2026-12-30T17:00:00.000Z");
 assert.equal(reportFilters({from:"2026-02-30"}).values.from,"");
});

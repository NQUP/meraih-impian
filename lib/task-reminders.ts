import type {Prisma} from "@prisma/client";
export async function sendTaskReminders(db:Prisma.TransactionClient,now:Date){
 const until=new Date(now.getTime()+86400000);
 // Only active assignments and unfinished tasks within 24 hours; dedupe key
 // protects concurrent scheduler invocations and repeated periodic runs.
 const candidates=await db.$queryRaw<{taskId:string;studentId:string;title:string;dueAt:Date}[]>`
 SELECT t.id AS "taskId", r.student_id AS "studentId", t.title, t.due_at AS "dueAt"
 FROM task_recipients r
 JOIN learning_tasks t ON t.id=r.task_id
 JOIN teacher_assignments a ON a.teacher_id=r.teacher_id AND a.student_id=r.student_id
 JOIN users s ON s.id=r.student_id AND s.role='STUDENT' AND s.disabled_at IS NULL
 JOIN users g ON g.id=r.teacher_id AND g.role='TEACHER' AND g.disabled_at IS NULL
 WHERE t.cancelled_at IS NULL AND t.due_at>${now.toISOString()}::timestamp AND t.due_at<=${until.toISOString()}::timestamp
 AND NOT EXISTS (SELECT 1 FROM quiz_attempts q WHERE q.task_id=t.id AND q.user_id=r.student_id AND q.status='COMPLETED')
 AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.dedupe_key='task-reminder:'||t.id::text||':'||r.student_id::text)
 ORDER BY t.due_at,r.student_id LIMIT 500`;
 const result=await db.notification.createMany({data:candidates.map(c=>({userId:c.studentId,dedupeKey:"task-reminder:"+c.taskId+":"+c.studentId,title:("Pengingat tugas: "+c.title).slice(0,160),body:"Tugas berakhir dalam 24 jam. Segera selesaikan sebelum tenggat.",href:"/tugas/"+c.taskId})),skipDuplicates:true});
 return result.count;
}

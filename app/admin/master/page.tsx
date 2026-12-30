import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {deleteResourceAction} from "@/app/actions";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {Feedback,PageNav} from "@/components/workspace-controls";
import {ConfirmSubmit} from "@/components/confirm-submit";
import {MasterDataModal,type MasterOptions} from "@/components/master-data-modal";
import {masterTab,masterTabs} from "@/lib/master-data";
import {cleanQuery,pageNumber} from "@/lib/guided-learning";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";

export default async function MasterManager({searchParams}:{searchParams:Promise<{tab?:string;q?:string;page?:string;message?:string;error?:string;baru?:string}>}){
 await requireAdmin();
 const [levels,classes,subjects,topics,p]=await Promise.all([
  prisma.educationLevel.findMany({orderBy:{sortOrder:"asc"}}),
  prisma.class.findMany({include:{educationLevel:true},orderBy:[{educationLevel:{sortOrder:"asc"}},{sortOrder:"asc"}]}),
  prisma.subject.findMany({include:{educationLevel:true,class:true},orderBy:{name:"asc"}}),
  prisma.topic.findMany({include:{subject:{include:{educationLevel:true,class:true}}},orderBy:{name:"asc"}}),
  searchParams
 ]);
 const tab=masterTab(p.tab),q=cleanQuery(p.q),limit=20;
 const rows={
  level:levels.map(({id,name,description,sortOrder})=>({id,name,description,sortOrder,subtitle:description??"Tanpa deskripsi"})),
  class:classes.map(({id,name,educationLevelId,sortOrder,educationLevel})=>({id,name,educationLevelId,sortOrder,subtitle:educationLevel.name})),
  subject:subjects.map(({id,name,description,educationLevelId,classId,educationLevel,class:cls})=>({id,name,description,educationLevelId,classId,subtitle:educationLevel.name+" · "+(cls?.name??"Semua kelas")})),
  topic:topics.map(({id,name,description,subjectId,subject})=>({id,name,description,subjectId,subtitle:subject.educationLevel.name+" · "+(subject.class?.name??"Umum")+" · "+subject.name}))
 }[tab].filter(row=>(row.name+" "+row.subtitle).toLowerCase().includes(q.toLowerCase()));
 const total=rows.length,page=Math.min(pageNumber(p.page),Math.max(1,Math.ceil(total/limit)));
 const options:MasterOptions={
  levels:levels.map(({id,name})=>({id,name})),
  classes:classes.map(({id,name,educationLevelId})=>({id,name,educationLevelId})),
  subjects:subjects.map(s=>({id:s.id,name:s.educationLevel.name+" · "+(s.class?.name??"Umum")+" · "+s.name}))
 };
 return <div className="dashboard-page">
  <DashboardHeading title="Data master" description="Kelola struktur jenjang, kelas, pelajaran dan topik." actions={<MasterDataModal key={tab} kind={tab} options={options} initialOpen={p.baru==="1"}/>}/>
  <Feedback error={p.error} message={p.message}/>
  <section className="dashboard-panel">
   <nav className="nav nav-pills gap-2 mb-4" aria-label="Jenis data master">{Object.entries(masterTabs).map(([key,label])=><Link className={"nav-link "+(tab===key?"active":"")} aria-current={tab===key?"page":undefined} href={"/admin/master?tab="+key} key={key}>{label}</Link>)}</nav>
   <FilterForm action="" className="workspace-filter"><input name="tab" type="hidden" value={tab}/><label className="workspace-filter-search"><span className="form-label">Cari {masterTabs[tab].toLowerCase()}</span><input className="form-control" name="q" defaultValue={q} placeholder="Cari nama atau jenjang"/></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Cari</SubmitButton>{q&&<Link href={"/admin/master?tab="+tab} className="btn btn-outline-secondary">Reset</Link>}</div></FilterForm>
   <div className="manage-stack">{rows.slice((page-1)*limit,page*limit).map(row=><article className="mi-master-row" key={row.id}>
     <div className="min-w-0"><strong className="break-words">{row.name}</strong><small>{row.subtitle}</small></div>
     <div className="mi-master-row-actions"><MasterDataModal kind={tab} options={options} record={row}/><ConfirmSubmit action={deleteResourceAction} fields={{resource:tab,id:row.id,q,page:String(page)}} title="Hapus data master?" label="Hapus" description="Data yang masih digunakan tidak dapat dihapus. Periksa kembali sebelum menghapus."/></div>
   </article>)}</div>
   {!total&&<DashboardEmpty title="Tidak ada data yang cocok"/>}
   <PageNav page={page} total={total} limit={limit} href={n=>"/admin/master?"+new URLSearchParams({tab,q,page:String(n)})}/>
  </section>
 </div>;
}

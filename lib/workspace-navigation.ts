export type WorkspaceRole = "ADMIN" | "TEACHER" | "STUDENT";
export type NavLink = { label: string; href: string; icon: string; aliases?: string[] };
export type NavGroup = { label: string; icon: string; children: NavLink[] };
export type NavEntry = NavLink | NavGroup;

const link = (label:string, href:string, icon:string, aliases?:string[]):NavLink => ({label,href,icon,aliases});

export const workspace = {
  ADMIN: {
    title:"Administrator", home:"/admin", navigation:[
      link("Dashboard","/admin","fa-gauge-high"),
      {label:"Konten pembelajaran",icon:"fa-book-open",children:[
        link("Bank soal","/admin/soal","fa-book-open"),
        link("Moderasi soal","/admin/review","fa-list-check"),
        link("Impor soal","/admin/impor","fa-file-import"),
        link("Materi","/admin/materi","fa-book"),
        link("Paket & tryout","/admin/paket","fa-layer-group",["/admin/voucher"]),
      ]},
      link("Pengguna","/admin/pengguna","fa-users"),
      {label:"Laporan",icon:"fa-chart-column",children:[
        link("Aktivitas belajar","/admin/laporan","fa-chart-line"),
        link("Laporan soal","/admin/laporan-soal","fa-flag"),
        link("Analisis soal","/admin/analisis","fa-chart-simple"),
        link("Audit aktivitas","/admin/audit","fa-clock-rotate-left"),
        link("Bantuan pengguna","/admin/bantuan","fa-headset"),
      ]},
      {label:"Pengaturan",icon:"fa-gear",children:[
        link("Data master","/admin/master","fa-sliders",["/admin/tambah"]),
        link("Pengaturan website","/admin/pengaturan","fa-gear"),
      ]},
    ],
  },
  TEACHER: {
    title:"Guru",home:"/guru",navigation:[
      link("Dashboard","/guru","fa-gauge-high"),
      {label:"Konten pembelajaran",icon:"fa-book-open",children:[
        link("Manajemen soal","/guru/soal","fa-book-open"),
        link("Impor soal","/guru/impor","fa-file-import"),
        link("Materi","/guru/materi","fa-book"),
        link("Paket & tryout","/guru/paket","fa-layer-group"),
      ]},
      {label:"Bimbingan",icon:"fa-users",children:[
        link("Kelas bimbingan","/guru/kelas","fa-users"),
        link("Siswa bimbingan","/guru/siswa","fa-user-graduate"),
        link("Tugas siswa","/guru/tugas","fa-list-check"),
        link("Analisis soal","/guru/analisis","fa-chart-simple"),
      ]},
    ],
  },
  STUDENT: {
    title:"Siswa",home:"/dashboard",navigation:[
      link("Dashboard","/dashboard","fa-gauge-high"),
      link("Tugas saya","/tugas","fa-list-check"),
      link("Agenda belajar","/agenda","fa-calendar-days"),
      link("Bank soal","/bank-soal","fa-book-open",["/jenjang","/kelas","/mata-pelajaran","/topik","/latihan"]),
      link("Materi","/materi","fa-book"),
      link("Tryout","/tryout","fa-stopwatch"),
      {label:"Aktivitas belajar",icon:"fa-chart-line",children:[
        link("Hasil latihan","/hasil","fa-square-poll-vertical"),
        link("Perkembangan","/perkembangan","fa-chart-simple"),
        link("Remedial","/remedial","fa-rotate-left"),
        link("Favorit","/favorit","fa-heart"),
      ]},
    ],
  },
} satisfies Record<WorkspaceRole,{title:string;home:string;navigation:NavEntry[]}>;

export function isGroup(entry:NavEntry):entry is NavGroup {
  return "children" in entry;
}

export const matchesRoute = (pathname:string,route:string) => pathname === route || pathname.startsWith(route+"/");

export function workspaceRoute(role:WorkspaceRole,pathname:string) {
  if (pathname === "/profil" || pathname === "/notifikasi" || pathname==="/bantuan") return true;
  if (role==="ADMIN") return matchesRoute(pathname,"/admin");
  if (role==="TEACHER") return matchesRoute(pathname,"/guru");
  return workspace.STUDENT.navigation.some(entry=>(isGroup(entry)?entry.children:[entry]).some(item=>[item.href,...(item.aliases??[])].some(route=>matchesRoute(pathname,route))));
}

export function activeWorkspaceLink(role:WorkspaceRole,pathname:string,tab?:string|null){
  const legacy:Record<string,string>={questions:"/admin/soal",packages:"/admin/paket",users:"/admin/pengguna"};
  const current=role==="ADMIN"&&pathname==="/admin"&&tab&&legacy[tab]?legacy[tab]:pathname;
  const items=workspace[role].navigation.flatMap(entry=>isGroup(entry)?entry.children:[entry]);
  return items.find(item=>item.href===workspace[role].home ? current===item.href :
    [item.href,...(item.aliases??[])].some(route=>matchesRoute(current,route)));
}

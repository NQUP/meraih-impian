"use client";
import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";

import Link from "next/link";
import { useMemo, useState } from "react";
import { deleteResourceAction, deleteUserAction, updateQuizStatusAction, updateUserRoleAction } from "@/app/actions";

type PackageRow = { id: string; title: string; level: string; questionCount: number; status: "DRAFT" | "PUBLISHED"; updatedAt: string };
type QuestionRow = { id: string; code: string; content: string; level: string; subject: string; status: "DRAFT" | "REVIEW" | "PUBLISHED"; updatedAt: string };
type UserRow = { id: string; name: string; email: string; role: "STUDENT" | "TEACHER" | "ADMIN"; level: string; updatedAt: string };

function Badge({ status }: { status: string }) {
  const published = status === "PUBLISHED";
  return <span className={`badge ${published ? "text-bg-success" : status === "REVIEW" ? "text-bg-warning" : "text-bg-secondary"}`}>{published ? "Terbit" : status === "REVIEW" ? "Review" : "Draf"}</span>;
}

function ActionMenu({ children }: { children: React.ReactNode }) {
  return <details className="relative"><summary className="btn btn-outline-secondary btn-sm list-none cursor-pointer">•••</summary><div className="absolute right-0 z-10 mt-2 w-44 rounded border border-slate-200 bg-white p-1 shadow-sm">{children}</div></details>;
}

export function AdminContentManager({ packages, questions, users, initialTab = "packages", notice }: {
  packages: PackageRow[];
  questions: QuestionRow[];
  users: UserRow[];
  initialTab?: string;
  notice?: { message?: string; error?: string };
}) {
  const tab = initialTab === "users" ? "users" : initialTab === "questions" ? "questions" : "packages";
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("all");
  const [status, setStatus] = useState("all");
  const levels = useMemo(() => [...new Set([...packages.map((item) => item.level), ...questions.map((item) => item.level), ...users.map((item) => item.level)].filter(Boolean))], [packages, questions, users]);
  const normalized = search.trim().toLowerCase();
  const matches = (text: string, itemLevel: string, itemStatus: string) => (!normalized || text.toLowerCase().includes(normalized)) && (level === "all" || itemLevel === level) && (status === "all" || itemStatus === status);
  const tabs = [["packages", "Paket Latihan"], ["questions", "Bank Soal"], ["users", "Pengguna"]] as const;
  const filteredPackages = packages.filter((item) => matches(`${item.title} ${item.level}`, item.level, item.status));
  const filteredQuestions = questions.filter((item) => matches(`${item.code} ${item.content} ${item.subject}`, item.level, item.status));
  const filteredUsers = users.filter((item) => matches(`${item.name} ${item.email} ${item.role}`, item.level, item.role));
  const createHref = tab === "questions" ? "/admin/soal/baru" : tab === "users" ? "/admin/pengguna/baru" : "/admin/paket";
  const createLabel = tab === "questions" ? "Tambah Soal" : tab === "users" ? "Tambah Pengguna" : "Tambah Paket";

  return <section>
    {notice?.message && <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{notice.message}</p>}
    {notice?.error && <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{notice.error}</p>}
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <p className="text-sm text-slate-500">Daftar konten dan pengguna terbaru.</p>
      <Link href={createHref} className="btn btn-primary">+ {createLabel}</Link>
    </div>
    <div className="mt-7 rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-4">
        <div className="nav nav-tabs flex-nowrap overflow-x-auto">{tabs.map(([value, label]) => <Link href={"/admin?tab="+value} key={value} aria-current={tab===value?"page":undefined} className={`nav-link ${tab === value ? "active" : ""}`}>{label}</Link>)}</div>
        <div className="grid gap-3 md:grid-cols-[1fr_160px_140px]">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={tab === "packages" ? "Cari nama paket atau mata pelajaran..." : tab === "questions" ? "Cari kode atau teks soal..." : "Cari nama atau email pengguna..."} className="form-control" />
          <select value={level} onChange={(event) => setLevel(event.target.value)} className="form-select"><option value="all">Semua jenjang</option>{levels.map((item) => <option value={item} key={item}>{item}</option>)}</select>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="form-select"><option value="all">Status</option>{tab === "users" ? <><option value="STUDENT">Siswa</option><option value="TEACHER">Guru</option><option value="ADMIN">Admin</option></> : <><option value="PUBLISHED">Terbit</option><option value="DRAFT">Draf</option><option value="REVIEW">Review</option></>}</select>
        </div>
      </div>
      <div className="overflow-x-auto"><table className="table table-hover align-middle mb-0 w-full min-w-[720px] text-left text-sm">
        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3">{tab === "questions" ? "Nama soal" : tab === "users" ? "Pengguna" : "Nama paket"}</th><th className="px-5 py-3">Jenjang</th><th className="px-5 py-3">{tab === "users" ? "Peran" : tab === "questions" ? "Mata pelajaran" : "Soal"}</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Diperbarui</th><th className="px-5 py-3 text-right">Aksi</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {tab === "packages" && filteredPackages.map((item) => <tr key={item.id} className="hover:bg-slate-50">
            <td className="px-5 py-4 font-semibold text-slate-700">{item.title}</td><td className="px-5 py-4 text-slate-500">{item.level}</td><td className="px-5 py-4 text-slate-500">{item.questionCount}</td><td className="px-5 py-4"><Badge status={item.status} /></td><td className="px-5 py-4 text-xs text-slate-400">{item.updatedAt}</td>
            <td className="px-5 py-4"><div className="flex justify-end gap-2"><Link href={`/admin/paket?edit=${item.id}`} className="text-xs font-semibold text-teal-700">Edit</Link><ActionMenu><MutationForm action={updateQuizStatusAction}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="status" value={item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"} /><SubmitButton className="dropdown-item" pendingText="Memproses…">Ubah ke {item.status === "PUBLISHED" ? "Draf" : "Terbit"}</SubmitButton></MutationForm><Link href={`/admin/paket?edit=${item.id}`} className="dropdown-item">Kelola Soal</Link><MutationForm action={deleteResourceAction}><input type="hidden" name="resource" value="quiz" /><input type="hidden" name="id" value={item.id} /><SubmitButton className="dropdown-item text-red-700" pendingText="Menghapus…">Hapus paket</SubmitButton></MutationForm></ActionMenu></div></td>
          </tr>)}
          {tab === "questions" && filteredQuestions.map((item) => <tr key={item.id} className="hover:bg-slate-50">
            <td className="max-w-84 px-5 py-4"><strong className="block text-slate-700">{item.code}</strong><span className="block truncate text-xs text-slate-400">{item.content}</span></td><td className="px-5 py-4 text-slate-500">{item.level}</td><td className="px-5 py-4 text-slate-500">{item.subject}</td><td className="px-5 py-4"><Badge status={item.status} /></td><td className="px-5 py-4 text-xs text-slate-400">{item.updatedAt}</td>
            <td className="px-5 py-4"><div className="flex justify-end gap-2"><Link href={`/admin/soal?edit=${item.id}`} className="text-xs font-semibold text-teal-700">Edit</Link><ActionMenu><Link href={`/admin/soal?edit=${item.id}`} className="dropdown-item">Kelola Soal</Link><MutationForm action={deleteResourceAction}><input type="hidden" name="resource" value="question" /><input type="hidden" name="id" value={item.id} /><SubmitButton className="dropdown-item text-red-700" pendingText="Menghapus…">Hapus soal</SubmitButton></MutationForm></ActionMenu></div></td>
          </tr>)}
          {tab === "users" && filteredUsers.map((item) => <tr key={item.id} className="hover:bg-slate-50">
            <td className="px-5 py-4"><strong className="block text-slate-700">{item.name}</strong><span className="text-xs text-slate-400">{item.email}</span></td><td className="px-5 py-4 text-slate-500">{item.level}</td><td className="px-5 py-4 text-slate-500">{item.role}</td><td className="px-5 py-4"><Badge status={item.role === "STUDENT" ? "PUBLISHED" : "DRAFT"} /></td><td className="px-5 py-4 text-xs text-slate-400">{item.updatedAt}</td>
            <td className="px-5 py-4"><div className="flex justify-end gap-2"><Link href={`/admin/pengguna/${item.id}`} className="text-xs font-semibold text-teal-700">Edit</Link><ActionMenu><MutationForm action={updateUserRoleAction} className="p-1"><input type="hidden" name="id" value={item.id} /><select name="role" defaultValue={item.role} className="form-select mb-1 w-full"><option value="STUDENT">Siswa</option><option value="TEACHER">Guru</option><option value="ADMIN">Admin</option></select><SubmitButton className="dropdown-item" pendingText="Menyimpan…">Simpan peran</SubmitButton></MutationForm><MutationForm action={deleteUserAction}><input type="hidden" name="id" value={item.id} /><SubmitButton className="dropdown-item text-red-700" pendingText="Menghapus…">Hapus pengguna</SubmitButton></MutationForm></ActionMenu></div></td>
          </tr>)}
          {((tab === "packages" && !filteredPackages.length) || (tab === "questions" && !filteredQuestions.length) || (tab === "users" && !filteredUsers.length)) && <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">Tidak ada data yang sesuai dengan pencarian.</td></tr>}
        </tbody>
      </table></div>
      <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">Menampilkan data sesuai filter.</div>
    </div>
  </section>;
}

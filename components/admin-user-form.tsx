import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
type UserFormAction = (formData: FormData) => Promise<void>;
type LevelOption = { id: string; name: string };
type ClassOption = { id: string; name: string; educationLevel: { name: string } };

export function AdminUserForm({
  action,
  levels,
  classes,
  user,
}: {
  action: UserFormAction;
  levels: LevelOption[];
  classes: ClassOption[];
  user?: { id: string; name: string; email: string; role: string; educationLevelId: string | null; classId: string | null };
}) {
  return <MutationForm className="form-grid" action={action}>
    {user && <input type="hidden" name="id" value={user.id} />}
    <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={user?.name} autoComplete="name" required minLength={3} maxLength={120} /></div>
    <div className="field"><label>Email</label><input className="form-control" name="email" type="email" defaultValue={user?.email} autoComplete="email" required maxLength={255} /></div>
    <div className="field"><label>{user ? "Kata sandi baru (opsional)" : "Kata sandi"}</label><input className="form-control" name="password" type="password" autoComplete="new-password" required={!user} minLength={user ? undefined : 8} maxLength={100} /><small>{user ? "Kosongkan jika tidak ingin mengganti kata sandi." : "Minimal 8 karakter."}</small></div>
    <div className="field"><label>Peran</label><select className="form-select" name="role" defaultValue={user?.role ?? "STUDENT"}><option value="STUDENT">Siswa</option><option value="TEACHER">Guru</option><option value="ADMIN">Admin</option></select></div>
    <div className="field"><label>Jenjang</label><select className="form-select" name="educationLevelId" defaultValue={user?.educationLevelId ?? ""}><option value="">Tidak ditentukan</option>{levels.map((level) => <option value={level.id} key={level.id}>{level.name}</option>)}</select></div>
    <div className="field"><label>Kelas</label><select className="form-select" name="classId" defaultValue={user?.classId ?? ""}><option value="">Tidak ditentukan</option>{classes.map((item) => <option value={item.id} key={item.id}>{item.educationLevel.name} · {item.name}</option>)}</select></div>
    <SubmitButton className="btn btn-primary w-fit" pendingText="Menyimpan…">{user ? "Simpan perubahan" : "Tambah pengguna"}</SubmitButton>
  </MutationForm>;
}

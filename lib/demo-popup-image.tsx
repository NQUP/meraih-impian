type AccountProps = { role: string; email: string; password: string; accent: string };

function Account({ role, email, password, accent }: AccountProps) {
  return <div style={{ display: "flex", flexDirection: "column", border: "2px solid #d4e4e1", borderRadius: 24, backgroundColor: "#ffffff", padding: "24px 34px", gap: 8, flex: 1 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 14, color: accent, fontSize: 36, fontWeight: 700 }}>
      <div style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: accent }} />{role}
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ fontSize: 25, color: "#526363" }}>Email</span>
      <span style={{ fontSize: Math.min(40, 1350 / email.length), fontWeight: 700, color: "#123b42" }}>{email}</span>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ fontSize: 25, color: "#526363" }}>Kata sandi</span>
      <span style={{ fontSize: Math.min(40, 1350 / password.length), fontWeight: 700, color: "#123b42" }}>{password}</span>
    </div>
  </div>;
}

export function DemoPopupImage({ adminEmail, teacherEmail, password }: { adminEmail: string; teacherEmail: string; password: string }) {
  return <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", backgroundColor: "#f0f7f5", borderRadius: 30, overflow: "hidden", fontFamily: "sans-serif" }}>
    <div style={{ display: "flex", flexDirection: "column", backgroundColor: "#103c43", color: "#ffffff", padding: "36px 56px 34px", gap: 6 }}>
      <div style={{ display: "flex", fontWeight: 700, fontSize: 30, gap: 8 }}><span>Meraih</span><span style={{ color: "#ffdb8b" }}>Impian</span></div>
      <div style={{ fontSize: 56, fontWeight: 700 }}>Akun demo</div>
      <div style={{ fontSize: 29, color: "#d7efeb" }}>Jelajahi dashboard Admin dan Guru.</div>
    </div>
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "28px 48px 22px", gap: 18 }}>
      <Account role="Administrator" email={adminEmail} password={password} accent="#176b70" />
      <Account role="Guru" email={teacherEmail} password={password} accent="#28658e" />
      <div style={{ display: "flex", justifyContent: "center", color: "#526363", fontSize: 23 }}>Khusus penggunaan pada lingkungan demo.</div>
    </div>
  </div>;
}

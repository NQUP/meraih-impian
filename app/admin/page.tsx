import { AdminContentManager } from "@/components/admin-content-manager";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; message?: string; error?: string }> }) {
  const [admin, params] = await Promise.all([requireAdmin(), searchParams]);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [
    userCount,
    questionCount,
    packageCount,
    completedAttemptCount,
    newUsers,
    newQuestions,
    newPackages,
    newAttempts,
    activityAttempts,
    levels,
    levelGroups,
    packages,
    questions,
    users,
  ] = await Promise.all([
    prisma.user.count({where:{role:"STUDENT"}}),
    prisma.question.count(),
    prisma.quiz.count(),
    prisma.quizAttempt.count({ where: { status: "COMPLETED" } }),
    prisma.user.count({ where: { role:"STUDENT",createdAt: { gte: monthStart } } }),
    prisma.question.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.quiz.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.quizAttempt.count({ where: { status: "COMPLETED", completedAt: { gte: monthStart } } }),
    prisma.quizAttempt.findMany({
      where: { status: "COMPLETED", completedAt: { gte: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 7) } },
      select: { completedAt: true },
    }),
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.user.groupBy({ by: ["educationLevelId"], where: { role: "STUDENT" }, _count: { _all: true } }),
    prisma.quiz.findMany({
      include: { subject: { include: { educationLevel: true } }, _count: { select: { quizQuestions: true } } },
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
    prisma.question.findMany({
      include: { subject: true, educationLevel: true },
      orderBy: { updatedAt: "desc" },
      take: 80,
    }),
    prisma.user.findMany({
      include: { educationLevel: true },
      orderBy: { updatedAt: "desc" },
      take: 80,
    }),
  ]);

  const activity = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now);
    day.setDate(now.getDate() - (6 - index));
    const count = activityAttempts.filter((attempt) => attempt.completedAt?.toDateString() === day.toDateString()).length;
    return { label: new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(day), count };
  });
  const maxActivity = Math.max(...activity.map((item) => item.count), 1);
  const totalStudents = levelGroups.reduce((total, item) => total + item._count._all, 0);
  const levelStats = levels.map((level) => ({
    name: level.name,
    count: levelGroups.find((item) => item.educationLevelId === level.id)?._count._all ?? 0,
  }));
  const monthLabel = now.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const metricCards = [
    { label: "Total siswa", value: userCount, growth: `+${newUsers} bulan ini`, icon: "fa-user-graduate", tone: "blue" },
    { label: "Total soal", value: questionCount, growth: `+${newQuestions} soal baru`, icon: "fa-book-open", tone: "violet" },
    { label: "Paket latihan", value: packageCount, growth: `+${newPackages} paket baru`, icon: "fa-layer-group", tone: "amber" },
    { label: "Latihan selesai", value: completedAttemptCount, growth: `+${newAttempts} bulan ini`, icon: "fa-circle-check", tone: "emerald" },
  ];

  return <div className="admin-dashboard mx-auto w-full max-w-7xl px-5 py-7 lg:px-10">
    <header className="admin-welcome">
      <div className="admin-welcome-copy">
        <p className="admin-welcome-eyebrow"><i aria-hidden="true" className="fa-solid fa-sparkles" /> Ruang pengelola</p>
        <h1>Ringkasan platform</h1>
        <p>Pantau aktivitas belajar dan kelola konten dari satu tempat.</p>
      </div>
      <div className="admin-welcome-meta">
        <span className="admin-period"><i aria-hidden="true" className="fa-regular fa-calendar" /> {monthLabel}</span>
        <span className="admin-profile">
          <span className="admin-profile-avatar">{admin.name.slice(0, 1).toUpperCase()}</span>
          <span><strong>{admin.name}</strong><small>Administrator</small></span>
        </span>
      </div>
    </header>

    <section className="admin-stat-grid" aria-label="Statistik platform">
      {metricCards.map((item, index) => <article className={`admin-stat-card tone-${item.tone}`} key={item.label} style={{ animationDelay: `${index * 70}ms` }}>
        <div className="admin-stat-top">
          <span className="admin-stat-icon"><i aria-hidden="true" className={`fa-solid ${item.icon}`} /></span>
          <span className="admin-stat-menu" aria-hidden="true">•••</span>
        </div>
        <p>{item.label}</p>
        <strong>{item.value.toLocaleString("id-ID")}</strong>
        <span className="admin-stat-growth"><i aria-hidden="true" className="fa-solid fa-arrow-trend-up" /> {item.growth}</span>
      </article>)}
    </section>

    <section className="admin-analytics-grid" aria-label="Analitik belajar">
      <article className="admin-analytics-card admin-activity-card">
        <div className="admin-card-heading">
          <span className="admin-card-icon blue"><i aria-hidden="true" className="fa-solid fa-chart-column" /></span>
          <div><h2>Aktivitas latihan</h2><p>Tryout selesai dalam 7 hari terakhir</p></div>
          <span className="admin-card-period">7 hari</span>
        </div>
        {activityAttempts.length ? <div className="admin-activity-chart">
          {activity.map((item) => <div className="admin-activity-column" key={item.label}>
            <span className={`admin-activity-bar ${item.count ? "has-value" : ""}`} style={{ height: `${item.count ? Math.max(12, (item.count / maxActivity) * 100) : 3}%` }} title={`${item.count} latihan`} />
            <small>{item.label}</small>
            <span className="admin-activity-count">{item.count}</span>
          </div>)}
        </div> : <div className="admin-chart-empty">
          <span><i aria-hidden="true" className="fa-solid fa-chart-simple" /></span>
          <strong>Belum ada aktivitas</strong>
          <p>Grafik akan terisi setelah siswa menyelesaikan tryout.</p>
        </div>}
      </article>

      <article className="admin-analytics-card">
        <div className="admin-card-heading">
          <span className="admin-card-icon violet"><i aria-hidden="true" className="fa-solid fa-graduation-cap" /></span>
          <div><h2>Siswa per jenjang</h2><p>Distribusi siswa terdaftar</p></div>
        </div>
        {totalStudents ? <div className="admin-level-list">{levelStats.map((item) => <div key={item.name}>
          <div><strong>{item.name}</strong><span>{Math.round((item.count / totalStudents) * 100)}% <small>({item.count})</small></span></div>
          <div className="admin-level-track"><span style={{ width: `${(item.count / totalStudents) * 100}%` }} /></div>
        </div>)}</div> : <div className="admin-level-empty">
          <i aria-hidden="true" className="fa-solid fa-user-plus" />
          <p>Belum ada siswa yang memilih jenjang.</p>
        </div>}
      </article>
    </section>

    <AdminContentManager
      key={params.tab ?? "packages"}
      initialTab={params.tab}
      notice={{ message: params.message, error: params.error }}
      packages={packages.map((item) => ({
        id: item.id,
        title: item.title,
        level: item.subject.educationLevel.name,
        questionCount: item._count.quizQuestions,
        status: item.status,
        updatedAt: item.updatedAt.toLocaleDateString("id-ID"),
      }))}
      questions={questions.map((item) => ({
        id: item.id,
        code: item.code,
        content: item.content.replace("[DATA DEMONSTRASI] ", ""),
        level: item.educationLevel.name,
        subject: item.subject.name,
        status: item.status,
        updatedAt: item.updatedAt.toLocaleDateString("id-ID"),
      }))}
      users={users.map((item) => ({
        id: item.id,
        name: item.name,
        email: item.email,
        role: item.role,
        level: item.educationLevel?.name ?? "-",
        updatedAt: item.updatedAt.toLocaleDateString("id-ID"),
      }))}
    />
  </div>;
}

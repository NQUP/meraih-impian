import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FormModal } from "@/components/form-modal";
import {
  DashboardHeading,
  DashboardPanel,
  DashboardEmpty,
} from "@/components/dashboard-ui";
import { PageNav } from "@/components/workspace-controls";
import { dateWib, pageNumber } from "@/lib/guided-learning";
import { sendSupport } from "./actions";
const faqs = [
  [
    "Bagaimana memulai latihan?",
    "Masuk sebagai siswa, pilih Bank soal dan gunakan filter jenjang, kelas, serta mata pelajaran. Kamu juga bisa memakai latihan acak.",
  ],
  [
    "Apakah layanan ini berbayar?",
    "Tidak. Latihan, materi, dan tryout tersedia gratis.",
  ],
  [
    "Bagaimana melaporkan soal yang salah?",
    "Buka pembahasan hasil latihan, pilih soal, lalu Laporkan kesalahan soal.",
  ],
  [
    "Bagaimana jika lupa kata sandi?",
    "Gunakan menu Lupa kata sandi saat login jika email pengiriman sudah aktif. Jika tidak, hubungi pengelola.",
  ],
  [
    "Bagaimana meminta penghapusan data akun?",
    "Buat pesan dengan kategori Akun. Admin akan meninjau permintaan. Jangan kirim kata sandi atau informasi pribadi yang tidak diperlukan.",
  ],
];
export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const [user, p, settings] = await Promise.all([
    getSession(),
    searchParams,
    prisma.siteSetting.findUnique({
      where: { id: "main" },
      select: { supportEmail: true },
    }),
  ]);
  const page = pageNumber(p.page),
    where = { userId: user?.id ?? "00000000-0000-0000-0000-000000000000" };
  const [total, tickets] = user
    ? await Promise.all([
        prisma.supportTicket.count({ where }),
        prisma.supportTicket.findMany({
          where,
          take: 20,
          skip: (page - 1) * 20,
          orderBy: { createdAt: "desc" },
        }),
      ])
    : [0, []];
  return (
    <div className="site-container max-w-4xl py-8">
      <DashboardHeading
        title="Pusat bantuan"
        description="Temukan jawaban umum atau hubungi pengelola Meraih Impian."
        actions={
          user ? (
            <FormModal
              title="Kirim pesan bantuan"
              trigger="Kirim pesan"
              action={sendSupport}
              submitLabel="Kirim"
            >
              <label>
                <span className="form-label">Kategori</span>
                <select name="category" className="form-select" required>
                  <option value="ACCOUNT">Akun</option>
                  <option value="LEARNING">Pembelajaran</option>
                  <option value="TECHNICAL">Masalah teknis</option>
                  <option value="OTHER">Lainnya</option>
                </select>
              </label>
              <label>
                <span className="form-label">Judul</span>
                <input
                  className="form-control"
                  name="subject"
                  required
                  minLength={5}
                  maxLength={120}
                />
              </label>
              <label>
                <span className="form-label">Pesan</span>
                <textarea
                  className="form-control"
                  name="message"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                />
              </label>
              <p className="text-sm text-slate-600">
                Jangan menyertakan kata sandi atau informasi pribadi yang tidak
                diperlukan.
              </p>
            </FormModal>
          ) : (
            <Link className="btn btn-primary btn-sm" href="/login">
              Masuk untuk mengirim pesan
            </Link>
          )
        }
      />
      <DashboardPanel title="Pertanyaan umum">
        {faqs.map(([q, a]) => (
          <details key={q} className="border-b py-3">
            <summary className="cursor-pointer font-semibold">{q}</summary>
            <p className="mt-2 text-sm text-slate-600">{a}</p>
          </details>
        ))}
        {settings?.supportEmail && (
          <p className="text-sm mt-4">
            Email bantuan:{" "}
            <a href={"mailto:" + settings.supportEmail}>
              {settings.supportEmail}
            </a>
          </p>
        )}
      </DashboardPanel>
      {user && (
        <DashboardPanel title="Pesan saya" className="mt-4">
          {tickets.length ? (
            tickets.map((t) => (
              <article key={t.id} className="border-b py-3">
                <div className="flex flex-wrap justify-between">
                  <strong>{t.subject}</strong>
                  <span
                    className={
                      "badge " +
                      (t.resolvedAt ? "text-bg-success" : "text-bg-warning")
                    }
                  >
                    {t.resolvedAt ? "Ditanggapi" : "Menunggu"}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{dateWib(t.createdAt)}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm">{t.message}</p>
                {t.resolution && (
                  <p className="alert alert-info mt-3 whitespace-pre-wrap">
                    <strong>Tanggapan Admin:</strong> {t.resolution}
                  </p>
                )}
              </article>
            ))
          ) : (
            <DashboardEmpty title="Belum ada pesan" />
          )}
          <PageNav
            page={page}
            total={total}
            limit={20}
            href={(n) => "/bantuan?page=" + n}
          />
        </DashboardPanel>
      )}
    </div>
  );
}

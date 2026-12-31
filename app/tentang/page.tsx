import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description:
    "Kenali Meraih Impian, platform pembelajaran gratis bagi pelajar SD, SMP, SMA, dan SMK, serta visi dan misi kami untuk mempermudah akses pendidikan.",
};

const audiences = [
  {
    title: "Siswa",
    icon: "fa-user-graduate",
    description:
      "Pelajari materi sesuai jenjang, berlatih mengerjakan soal, ikuti tryout, dan kenali bagian yang masih perlu kamu pelajari.",
  },
  {
    title: "Guru",
    icon: "fa-chalkboard-user",
    description:
      "Susun soal dan materi pembelajaran, kelola tugas siswa bimbingan, serta evaluasi hasil belajar mereka.",
  },
  {
    title: "Orang tua",
    icon: "fa-people-roof",
    description:
      "Dampingi anak membangun kebiasaan belajar mandiri dan gunakan hasil latihan sebagai bahan diskusi di rumah.",
  },
];

const missions = [
  "Mempermudah akses terhadap sumber pembelajaran digital.",
  "Menyediakan latihan, materi, dan pembahasan yang bermanfaat.",
  "Mendukung guru dalam menyiapkan kegiatan pembelajaran.",
  "Mendorong siswa belajar mandiri dan mengevaluasi kemampuan sendiri.",
];

const commitments = [
  {
    title: "Akses gratis",
    description: "Materi, bank soal, dan tryout yang tersedia dapat digunakan tanpa biaya berlangganan.",
  },
  {
    title: "Mudah digunakan",
    description: "Pembelajaran dapat diakses melalui HP maupun komputer, sesuai kebutuhan masing-masing.",
  },
  {
    title: "Konten yang terus dikembangkan",
    description: "Kami berupaya memperbarui dan memperbaiki materi, soal, serta pembahasan secara bertahap.",
  },
  {
    title: "Perlindungan data",
    description: "Kami berupaya menjaga informasi pengguna dan menyediakan kanal untuk menyampaikan laporan.",
  },
];

export default function AboutPage() {
  return (
    <div>
      <section className="bg-white border-b border-slate-200">
        <div className="site-container grid items-center gap-8 py-10 md:py-16 lg:grid-cols-[1fr_1fr] lg:gap-14 lg:py-20">
          <div>
            <p className="mb-3 text-sm font-semibold text-teal-700">Tentang Meraih Impian</p>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Kesempatan belajar untuk setiap pelajar.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
              Meraih Impian adalah platform pembelajaran digital yang membantu pelajar Indonesia memahami pelajaran, mempersiapkan ujian, dan mengembangkan kemampuan belajar secara mandiri.
            </p>
            <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">
              Kami menyediakan materi, bank soal, pembahasan, serta tryout gratis untuk jenjang SD, SMP, SMA, dan SMK.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link className="btn btn-primary" href="/bank-soal">
                Jelajahi bank soal <i className="fa-solid fa-arrow-right ms-2" aria-hidden="true" />
              </Link>
              <Link className="btn btn-outline-secondary" href="/registrasi">Daftar gratis</Link>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#d9e7e1] lg:aspect-[5/4]">
            <Image
              src="/brand/study-hero.webp"
              alt="Pelajar belajar bersama menggunakan buku dan laptop"
              fill
              preload
              sizes="(min-width: 1024px) 580px, (min-width: 640px) 90vw, 100vw"
              className="object-cover object-center"
            />
          </div>
        </div>
      </section>

      <section className="site-container py-10 md:py-16" aria-labelledby="latar-belakang">
        <div className="grid gap-5 md:grid-cols-[.8fr_1.2fr] md:gap-12">
          <h2 id="latar-belakang" className="max-w-md text-2xl font-bold leading-snug tracking-tight text-slate-900 sm:text-3xl">
            Mengapa Meraih Impian hadir?
          </h2>
          <div className="space-y-4 text-base leading-8 text-slate-600">
            <p>
              Setiap pelajar memiliki potensi dan cara belajar yang berbeda. Namun, keterbatasan akses terhadap latihan dan sumber belajar dapat menjadi hambatan untuk mengembangkan kemampuan tersebut.
            </p>
            <p>
              Meraih Impian dibangun dengan tujuan memperluas kesempatan belajar melalui sumber pembelajaran yang terstruktur, mudah digunakan, dan gratis. Kami ingin membantu siswa belajar dari setiap proses, bukan sekadar mengejar nilai akhir.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#eaf5f2] border-y border-[#dce9e5]" aria-label="Visi dan misi">
        <div className="site-container grid gap-8 py-10 md:grid-cols-2 md:gap-12 md:py-14">
          <article className="md:border-r md:border-[#c9ded8] md:pe-12">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white text-lg text-teal-800">
                <i className="fa-solid fa-bullseye" aria-hidden="true" />
              </span>
              <h2 className="text-2xl font-bold text-slate-900">Visi kami</h2>
            </div>
            <p className="max-w-md text-lg leading-8 text-[var(--mi-deep)]">
              Menjadi platform pembelajaran digital yang membantu pelajar Indonesia meraih potensi terbaiknya melalui akses belajar yang mudah dan terjangkau.
            </p>
          </article>
          <article>
            <div className="mb-4 flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white text-lg text-teal-800">
                <i className="fa-solid fa-flag" aria-hidden="true" />
              </span>
              <h2 className="text-2xl font-bold text-slate-900">Misi kami</h2>
            </div>
            <ul className="space-y-3 ps-0 text-sm leading-6 text-slate-700 sm:text-base">
              {missions.map((mission) => (
                <li key={mission} className="flex items-start gap-3">
                  <i className="fa-solid fa-check mt-1.5 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>{mission}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section className="bg-white border-b border-slate-200" aria-labelledby="untuk-siapa">
        <div className="site-container py-10 md:py-16">
          <h2 id="untuk-siapa" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Untuk siapa Meraih Impian?
          </h2>
          <div className="mt-6 grid divide-y divide-slate-200 md:mt-8 md:grid-cols-3 md:divide-x md:divide-y-0">
            {audiences.map((audience) => (
              <article key={audience.title} className="py-5 first:pt-0 last:pb-0 md:px-7 md:py-0 md:first:ps-0 md:last:pe-0">
                <span className="mb-4 grid size-11 place-items-center rounded-lg bg-[#eaf5f2] text-lg text-teal-800">
                  <i className={`fa-solid ${audience.icon}`} aria-hidden="true" />
                </span>
                <h3 className="mb-2 text-xl font-semibold text-slate-900">{audience.title}</h3>
                <p className="text-sm leading-7 text-slate-600 sm:text-base">{audience.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-container py-10 md:py-16" aria-labelledby="komitmen">
        <div className="grid gap-6 lg:grid-cols-[.75fr_1.25fr] lg:gap-14">
          <div>
            <h2 id="komitmen" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Komitmen kami</h2>
            <p className="mt-3 max-w-sm text-base leading-7 text-slate-600">Belajar lebih baik dimulai dengan akses yang mudah, isi yang bermanfaat, dan perhatian pada kenyamanan pengguna.</p>
            <Link href="/privasi" className="mi-text-link mt-4">
              Kebijakan Privasi <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-x-7 gap-y-6 sm:grid-cols-2">
            {commitments.map((commitment) => (
              <article key={commitment.title} className="border-s-2 border-teal-600 ps-4">
                <h3 className="font-semibold text-slate-900">{commitment.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{commitment.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="bantuan" className="scroll-mt-24 border-t border-slate-200 bg-white">
        <div className="site-container py-9 md:py-12">
          <div id="kontak" className="flex scroll-mt-24 flex-col gap-5 rounded-xl bg-[var(--mi-deep)] px-6 py-7 text-white sm:px-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">Ada pertanyaan atau saran?</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-teal-50">
                Kami terbuka terhadap masukan untuk meningkatkan Meraih Impian. Buka pusat bantuan untuk menemukan jawaban atau menyampaikan pesan kepada pengelola.
              </p>
            </div>
            <Link className="btn btn-light shrink-0 self-start md:self-center" href="/bantuan">
              <i className="fa-solid fa-headset me-2" aria-hidden="true" /> Pusat Bantuan
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

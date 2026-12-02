import Link from "next/link";

export default function AboutPage() {
  return <div>
    <section className="bg-gradient-to-br from-blue-50 via-white to-slate-50 px-5 py-16 md:py-24">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Tentang Meraih Impian</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-slate-900 md:text-5xl">Belajar lebih terarah, selangkah demi selangkah.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">Meraih Impian membantu pelajar menemukan latihan yang sesuai, memahami pembahasan, dan melihat perkembangan belajarnya dalam satu ruang.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700" href="/registrasi">Mulai belajar</Link>
          <Link className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:border-blue-200 hover:text-blue-700" href="/tryout">Jelajahi tryout</Link>
        </div>
      </div>
    </section>
    <section className="px-5 py-14">
      <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-3">
        <article className="animate-rise-in rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg">
          <h2 className="font-semibold text-slate-900">Latihan yang terarah</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">Jelajahi materi dan paket latihan berdasarkan jenjang serta mata pelajaran.</p>
        </article>
        <article className="animate-rise-in rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg [animation-delay:100ms]">
          <h2 className="font-semibold text-slate-900">Pahami pembahasan</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">Gunakan pembahasan untuk belajar dari setiap jawaban, bukan sekadar melihat nilai.</p>
        </article>
        <article className="animate-rise-in rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg [animation-delay:200ms]">
          <h2 className="font-semibold text-slate-900">Progres yang terlihat</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">Pantau hasil latihan untuk mengetahui materi yang sudah dikuasai dan perlu dipelajari lagi.</p>
        </article>
      </div>
    </section>
    <section className="bg-slate-50 px-5 py-12" id="bantuan">
      <div className="mx-auto flex max-w-4xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Ada pertanyaan?</h2>
          <p className="mt-1 text-sm text-slate-600">Hubungi kami untuk bantuan menggunakan platform.</p>
        </div>
        <p className="text-sm font-medium text-slate-600" id="kontak">Informasi kontak akan tersedia di sini.</p>
      </div>
    </section>
  </div>;
}

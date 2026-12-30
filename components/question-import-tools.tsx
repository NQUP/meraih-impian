type DownloadLinks = { excel:string; csv:string };

function FileDownloads({links,action,primary=false}:{links:DownloadLinks;action:"Unduh template"|"Ekspor soal";primary?:boolean}){
  return <div className="mt-4 grid grid-cols-2 gap-2">
    <a href={links.excel} className={`btn ${primary?"btn-primary":"btn-outline-primary"}`} aria-label={`${action} Excel`}>
      <i className="fa-regular fa-file-excel mr-1.5" aria-hidden="true"/>Excel
    </a>
    <a href={links.csv} className="btn btn-outline-secondary" aria-label={`${action} CSV`}>
      <i className="fa-solid fa-file-csv mr-1.5" aria-hidden="true"/>CSV
    </a>
  </div>;
}

export function QuestionImportTools({template}:{template:DownloadLinks}){
  return <section className="dashboard-panel question-import-panel question-import-template" aria-label="Template dan panduan impor">
      <h2>Unduh template</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">Gunakan format yang tersedia agar kolom soal sesuai.</p>
      <FileDownloads links={template} action="Unduh template" primary/>
      <details className="mt-5 border-t border-slate-200 pt-4 text-sm leading-relaxed text-slate-600">
        <summary className="cursor-pointer font-semibold text-slate-800">Panduan impor</summary>
        <ol className="mt-2 list-decimal space-y-2 pl-5">
          <li>Isi template dengan soal, opsi sesuai tipe, kunci jawaban dan pembahasan. Kode soal dibuat otomatis.</li>
          <li>Pilih jenjang, kelas, mata pelajaran dan topik yang sesuai di formulir.</li>
          <li>Unggah file, periksa hasil validasi, lalu konfirmasi impor.</li>
        </ol>
        <p className="mt-3 text-xs leading-relaxed">Kesulitan: 1 (mudah), 2 (sedang), 3 (sulit). Semester dan kurikulum boleh kosong. Simpan CSV sebagai UTF-8 dengan pemisah koma.</p>
      </details>
    </section>;
}

export function QuestionExportTools({links,own=false}:{links:DownloadLinks;own?:boolean}){
  return <section className="dashboard-panel question-import-panel question-import-export">
      <h2>Ekspor bank soal</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{own?"Unduh soal buatanmu dalam penugasan saat ini.":"Unduh seluruh bank soal yang tersimpan."}</p>
      <FileDownloads links={links} action="Ekspor soal"/>
    </section>;
}

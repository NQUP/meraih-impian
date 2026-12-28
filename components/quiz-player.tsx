"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type PlayerQuestion = { id: string; content: string; options: { label: string; content: string }[] };

export function QuizPlayer({ attemptId, durationMinutes, startedAt, questions, initialAnswers = {} }: { attemptId: string; durationMinutes: number; startedAt: string; questions: PlayerQuestion[]; initialAnswers?: Record<string, string> }) {
  const router = useRouter();
  const storageKey = `meraih-impian:attempt:${attemptId}`;
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return initialAnswers;
    try {
      const stored = JSON.parse(window.localStorage.getItem(storageKey) ?? "{}") as Record<string, string>;
      return { ...stored, ...initialAnswers };
    } catch { return initialAnswers; }
  });
  const [secondsLeft, setSecondsLeft] = useState(() => Math.max(0, durationMinutes * 60 - Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)));
  const [submitting, setSubmitting] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Jawaban tersimpan otomatis");
  const question = questions[current];
  const formattedTime = useMemo(() => `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`, [secondsLeft]);


  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(answers));
  }, [answers, storageKey]);

  useEffect(() => {
    const timer = window.setInterval(() => setSecondsLeft((value) => Math.max(value - 1, 0)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0 && !submitting) void submit();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  async function saveAnswer(questionId: string, selectedLabel: string) {
    setAnswers((currentAnswers) => ({ ...currentAnswers, [questionId]: selectedLabel }));
    setSaveStatus("Menyimpan jawaban...");
    try {
      const response = await fetch(`/api/attempts/${attemptId}/answer`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questionId, selectedLabel }) });
      setSaveStatus(response.ok ? "Jawaban tersimpan otomatis" : "Tersimpan di perangkat, akan dikirim saat selesai");
    } catch {
      setSaveStatus("Tersimpan di perangkat, akan dikirim saat selesai");
    }
  }

  async function submit() {
    if (submitting) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/attempts/${attemptId}/submit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: Object.entries(answers).map(([questionId, selectedLabel]) => ({ questionId, selectedLabel })) }) });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: string } | null;
        alert(payload?.error ?? "Jawaban belum dapat dikirim. Silakan coba lagi.");
        return;
      }
      window.localStorage.removeItem(storageKey);
      router.push(`/hasil/${attemptId}`);
    } catch {
      alert("Koneksi gagal. Jawaban tersimpan di perangkat dan dapat dikirim kembali.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!question) return <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">Soal belum tersedia.</div>;
  const answeredCount = Object.keys(answers).length;
  return <div className="min-h-screen bg-white"><header className="flex h-[66px] items-center justify-between border-b border-slate-100 px-5 sm:px-10"><Link href="/bank-soal" className="text-sm text-slate-500 hover:text-blue-600">← Kembali ke Bank Soal</Link><Link href="/" className="hidden font-bold text-blue-700 sm:block">meraih impian</Link><span className="rounded-md bg-blue-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-blue-600">Mode latihan</span></header><div className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-9 lg:grid-cols-[minmax(0,1fr)_270px] lg:px-10"><section><p className="text-xs text-slate-400">Fokus pada prosesnya. Satu soal, satu pemahaman baru.</p><div className="mt-9 flex items-center justify-between"><span className="rounded bg-blue-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-blue-600">Soal {current + 1} dari {questions.length}</span><span className="text-xs text-slate-400">Tandai untuk ditinjau ⚑</span></div><article className="mt-6"><h1 className="text-xl font-bold leading-8 text-slate-800">{question.content.replace("[DATA DEMONSTRASI] ", "")}</h1><div className="mt-7 space-y-3">{question.options.map((option) => { const selected = answers[question.id] === option.label; return <button type="button" className={`flex w-full items-center gap-4 rounded-xl border px-4 py-4 text-left text-sm transition ${selected ? "border-blue-600 bg-blue-50 text-blue-800 shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"}`} key={option.label} onClick={() => void saveAnswer(question.id, option.label)}><span className={`grid size-7 shrink-0 place-items-center rounded-md text-xs font-bold ${selected ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"}`}>{option.label}</span><span>{option.content}</span>{selected && <span className="ml-auto text-blue-600">✓</span>}</button>; })}</div></article><div className="mt-12 flex items-center justify-between gap-4"><button className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40" type="button" disabled={current === 0} onClick={() => setCurrent((value) => Math.max(0, value - 1))}>← Sebelumnya</button><button className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700" type="button" onClick={() => setCurrent((value) => Math.min(questions.length - 1, value + 1))}>{current === questions.length - 1 ? "Periksa jawaban" : "Selanjutnya →"}</button></div><p className="mt-5 text-xs text-emerald-600">✓ {saveStatus}</p></section><aside className="lg:border-l lg:border-slate-100 lg:pl-8"><div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Sisa waktu</p><strong className="mt-1 block text-3xl tracking-tight text-blue-600">{formattedTime}</strong><span className="text-xs text-slate-400">dari {durationMinutes} menit</span></div><section className="mt-12"><h2 className="font-semibold text-slate-800">Navigasi soal</h2><p className="mt-1 text-xs text-slate-500">{answeredCount} dari {questions.length} soal terjawab</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${(answeredCount / questions.length) * 100}%` }} /></div><div className="mt-6 grid grid-cols-5 gap-2">{questions.map((item, index) => <button key={item.id} type="button" className={`grid size-10 place-items-center rounded-lg text-sm font-semibold ${index === current ? "bg-blue-600 text-white" : answers[item.id] ? "bg-blue-100 text-blue-700" : "bg-slate-50 text-slate-500 hover:bg-slate-100"}`} onClick={() => setCurrent(index)}>{index + 1}</button>)}</div><div className="mt-5 space-y-2 text-[11px] text-slate-500"><p><span className="mr-2 inline-block size-2 rounded-sm bg-blue-100" />Sudah dijawab</p><p><span className="mr-2 inline-block size-2 rounded-sm bg-blue-600" />Soal aktif</p><p><span className="mr-2 inline-block size-2 rounded-sm bg-slate-100" />Belum dijawab</p></div></section><div className="mt-8 border-t border-slate-100 pt-6"><p className="mb-4 text-xs leading-5 text-slate-500">Periksa jawabanmu sebelum mengumpulkan latihan.</p><button className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50" type="button" disabled={submitting} onClick={() => void submit()}>{submitting ? "Mengirim..." : "Kumpulkan Jawaban"}</button><p className="mt-3 text-center text-[11px] text-slate-400">Kamu masih memiliki {questions.length - answeredCount} soal yang belum dijawab.</p></div></aside></div></div>;
}

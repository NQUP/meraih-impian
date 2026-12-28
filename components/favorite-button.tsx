"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function FavoriteButton({ questionId, initiallyFavorite = false }: { questionId: string; initiallyFavorite?: boolean }) {
  const [favorite, setFavorite] = useState(initiallyFavorite);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  async function toggle() {
    setPending(true);
    try {const response = await fetch("/api/favorites", { method: favorite ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questionId }) });
    if (response.ok) { setFavorite(!favorite); router.refresh(); }
    } catch { /* Keep the existing favorite state. */ } finally {setPending(false); }
  }
  return <button type="button" disabled={pending} aria-pressed={favorite} onClick={() => void toggle()} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${favorite ? "bg-amber-50 text-amber-600" : "bg-slate-100 text-slate-500"}`}>{favorite ? "★ Tersimpan" : "☆ Favorit"}</button>;
}

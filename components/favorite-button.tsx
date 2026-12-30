"use client";
import {createSubmissionGate} from "@/lib/submission-gate";
import {PendingLabel} from "@/components/loading-indicator";

import { useRef,useState } from "react";
import { useRouter } from "next/navigation";

export function FavoriteButton({ questionId, initiallyFavorite = false }: { questionId: string; initiallyFavorite?: boolean }) {
  const [favorite, setFavorite] = useState(initiallyFavorite);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const gate=useRef(createSubmissionGate());
  async function toggle() {
    if(!gate.current.acquire())return;
    setPending(true);
    try {const response = await fetch("/api/favorites", { method: favorite ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questionId }) });
    if (response.ok) { setFavorite(!favorite); router.refresh(); }
    } catch { /* Keep the existing favorite state. */ } finally {gate.current.release();setPending(false); }
  }
  return <button type="button" disabled={pending} aria-busy={pending} aria-pressed={favorite} onClick={() => void toggle()} className={`btn btn-sm ${favorite ? "btn-warning" : "btn-outline-secondary"}`}><PendingLabel pending={pending} pendingText="Memproses…">{favorite ? "★ Tersimpan" : "☆ Favorit"}</PendingLabel></button>;
}

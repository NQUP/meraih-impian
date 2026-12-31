"use client";

import { useEffect, useRef } from "react";
import { centerAlert } from "@/lib/alerts";

const storageKey = "meraih-impian:demo-popup:v1";

export function DemoPopup({ adminEmail, teacherEmail, password }: { adminEmail: string; teacherEmail: string; password: string }) {
  const shown = useRef(false);

  useEffect(() => {
    if (shown.current) return;
    try {
      if (sessionStorage.getItem(storageKey)) return;
    } catch { /* The popup still works when browser storage is blocked. */ }
    shown.current = true;
    void centerAlert({
      imageUrl: "/api/demo-popup",
      imageAlt: `Akun demo Meraih Impian. Admin: ${adminEmail}. Guru: ${teacherEmail}. Kata sandi kedua akun: ${password}.`,
      imageWidth: "100%",
      width: 540,
      padding: "1rem",
      titleText: "",
      confirmButtonText: "Tutup",
      showCloseButton: true,
      closeButtonAriaLabel: "Tutup popup",
      animation: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      willOpen: (popup) => {
        popup.setAttribute("aria-label", "Akun demo Meraih Impian");
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          popup.style.setProperty("animation", "none", "important");
          popup.style.setProperty("transition", "none", "important");
        }
      },
      allowEscapeKey: true,
      allowOutsideClick: true,
      didOpen: () => {
        try { sessionStorage.setItem(storageKey, "1"); } catch { /* Optional persistence. */ }
      },
    });
  }, [adminEmail, teacherEmail, password]);

  return null;
}

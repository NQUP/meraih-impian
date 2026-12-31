import { ImageResponse } from "next/og";
import { createElement } from "react";
import { getDemoPopupConfig } from "@/lib/demo-popup-config";
import { DemoPopupImage } from "@/lib/demo-popup-image";

export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, noarchive",
};

export function GET() {
  const demo = getDemoPopupConfig();
  if (!demo) return new Response(null, { status: 404, headers });
  return new ImageResponse(createElement(DemoPopupImage, demo), {
    width: 1080,
    height: 900,
    headers,
  });
}

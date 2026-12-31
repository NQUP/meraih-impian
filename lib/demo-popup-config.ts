import "server-only";

export function getDemoPopupConfig() {
  if (process.env.DEMO_POPUP_ENABLED !== "true") return null;
  const password = process.env.DEMO_POPUP_PASSWORD;
  const adminEmail = process.env.DEMO_ADMIN_EMAIL || "admin@gmail.com";
  const teacherEmail = process.env.DEMO_TEACHER_EMAIL || "guru@gmail.com";
  if (!password || password.length > 48 || adminEmail.length > 80 || teacherEmail.length > 80) return null;
  return { adminEmail, teacherEmail, password };
}

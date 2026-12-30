"use client";

import Link from "@/components/navigation-link";
import Image from "next/image";
import { BrandLogo } from "@/components/brand-logo";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { logoutAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import {
  workspaceThemeCookie,
  type WorkspaceTheme,
} from "@/lib/workspace-theme";
import {
  activeWorkspaceLink,
  isGroup,
  workspace,
  workspaceRoute,
  type NavGroup,
  type NavLink,
  type WorkspaceRole,
} from "@/lib/workspace-navigation";

type WorkspaceUser = {
  name: string;
  email: string;
  role: WorkspaceRole;
  unread: number;
  avatarUrl: string | null;
};
const icon = (name: string) => (
  <i className={`fa-solid ${name} workspace-nav-icon`} aria-hidden="true" />
);

function SidebarLink({
  item,
  activeHref,
  onNavigate,
  nested = false,
}: {
  item: NavLink;
  activeHref?: string;
  onNavigate: () => void;
  nested?: boolean;
}) {
  const active = activeHref === item.href;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      onNavigate={onNavigate}
      className={`nav-link workspace-nav-item ${active ? "active" : ""} ${nested ? "workspace-nav-child" : ""}`}
    >
      {!nested && icon(item.icon)}
      <span>{item.label}</span>
    </Link>
  );
}

function SidebarGroup({
  group,
  activeHref,
  onNavigate,
  open,
  onToggle,
}: {
  group: NavGroup;
  activeHref?: string;
  onNavigate: () => void;
  open: boolean;
  onToggle: () => void;
}) {
  const active = group.children.some((item) => item.href === activeHref);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        className={`nav-link workspace-nav-item workspace-nav-group ${active ? "current-group" : ""}`}
        aria-controls={id}
        aria-expanded={open}
        onClick={onToggle}
      >
        {icon(group.icon)}
        <span>{group.label}</span>
        <i
          className="fa-solid fa-chevron-right workspace-nav-chevron"
          aria-hidden="true"
        />
      </button>
      <div
        id={id}
        inert={!open}
        aria-hidden={!open}
        className={`workspace-subnav-collapse ${open ? "is-open" : ""}`}
      >
        <div className="workspace-subnav-inner">
          <div className="workspace-subnav">
            {group.children.map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                activeHref={activeHref}
                onNavigate={onNavigate}
                nested
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function AccountMenu({
  user,
  onNavigate,
  theme,
  onThemeChange,
}: {
  user: WorkspaceUser;
  onNavigate: () => void;
  theme: WorkspaceTheme;
  onThemeChange: (theme: WorkspaceTheme) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const initials =
    user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("") || "U";
  function close() {
    setOpen(false);
    onNavigate();
  }
  return (
    <div ref={root} className="dropdown workspace-account">
      <button
        ref={trigger}
        type="button"
        className="btn btn-light workspace-account-toggle"
        aria-label="Menu akun"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="workspace-avatar overflow-hidden" aria-hidden="true">
          {user.avatarUrl ? (
            <Image
              unoptimized
              src={user.avatarUrl}
              alt=""
              width={36}
              height={36}
              className="h-full w-full object-cover"
            />
          ) : (
            initials
          )}
        </span>
        <span className="workspace-account-name">
          <strong>{user.name}</strong>
          <small>{workspace[user.role].title}</small>
        </span>
        <i
          className="fa-solid fa-chevron-down text-xs text-slate-500"
          aria-hidden="true"
        />
      </button>
      <div
        id={id}
        inert={!open}
        aria-hidden={!open}
        className={`dropdown-menu dropdown-menu-end workspace-account-dropdown ${open ? "show" : ""}`}
      >
        <div className="px-3 py-2">
          <p className="font-semibold whitespace-normal break-words text-sm">
            {user.name}
          </p>
          <p className="mt-1 break-all text-xs text-slate-500">{user.email}</p>
        </div>
        <hr className="dropdown-divider" />
        <Link className="dropdown-item" href="/profil" onClick={close}>
          <i className="fa-regular fa-user" aria-hidden="true" /> Profil saya
        </Link>
        <Link className="dropdown-item" href="/" onClick={close}>
          <i className="fa-solid fa-globe" aria-hidden="true" /> Lihat website
        </Link>
        <Link className="dropdown-item" href="/tentang#bantuan" onClick={close}>
          <i className="fa-regular fa-circle-question" aria-hidden="true" />{" "}
          Pusat bantuan
        </Link>
        <hr className="dropdown-divider" />
        <div className="workspace-theme-choice px-3 py-2">
          <p className="text-xs font-semibold mb-2" id={id + "-theme"}>
            Tema tampilan
          </p>
          <div
            role="group"
            aria-labelledby={id + "-theme"}
            className="flex gap-2"
          >
            <button
              type="button"
              className={
                "btn btn-sm flex-1 " +
                (theme === "soft" ? "btn-primary" : "btn-outline-secondary")
              }
              aria-pressed={theme === "soft"}
              onClick={() => onThemeChange("soft")}
            >
              <i className="fa-regular fa-sun me-1" aria-hidden="true" /> Terang
            </button>
            <button
              type="button"
              className={
                "btn btn-sm flex-1 " +
                (theme === "dark" ? "btn-primary" : "btn-outline-secondary")
              }
              aria-pressed={theme === "dark"}
              onClick={() => onThemeChange("dark")}
            >
              <i className="fa-regular fa-moon me-1" aria-hidden="true" /> Gelap
            </button>
          </div>
        </div>
        <hr className="dropdown-divider" />
        <form action={logoutAction}>
          <SubmitButton
            className="dropdown-item text-danger"
            pendingText="Sedang keluar…"
          >
            <i
              className="fa-solid fa-arrow-right-from-bracket"
              aria-hidden="true"
            />{" "}
            Keluar
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}

function WorkspaceLayout({
  user,
  pathname,
  tab,
  children,
  theme,
  onThemeChange,
}: {
  user: WorkspaceUser;
  pathname: string;
  tab: string | null;
  children: React.ReactNode;
  theme: WorkspaceTheme;
  onThemeChange: (theme: WorkspaceTheme) => void;
}) {
  const config = workspace[user.role];
  const active = activeWorkspaceLink(user.role, pathname, tab);
  const currentGroup = config.navigation.find(
    (entry) =>
      isGroup(entry) &&
      entry.children.some((item) => item.href === active?.href),
  );
  const pageLabel =
    pathname === "/profil"
      ? "Profil"
      : pathname === "/notifikasi"
        ? "Notifikasi"
        : (active?.label ?? "Ruang kerja");
  const navId = useId();
  const routeKey = pathname + "?" + (tab ?? "");
  // One selected group per route, with the active route as the default.
  const [expanded, setExpanded] = useState<{
    route: string;
    group: string | null;
  }>({ route: routeKey, group: currentGroup?.label ?? null });
  const openGroup =
    expanded.route === routeKey
      ? expanded.group
      : (currentGroup?.label ?? null);
  if (expanded.route !== routeKey)
    setExpanded({ route: routeKey, group: currentGroup?.label ?? null });
  function toggleGroup(label: string) {
    setExpanded({ route: routeKey, group: openGroup === label ? null : label });
  }
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const [mobileRoute, setMobileRoute] = useState<string | null>(null);
  const mobileOpen = mobileRoute === routeKey;
  useEffect(() => {
    if (!mobileOpen) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileRoute(null);
        menuTrigger.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [mobileOpen]);
  function closeMobile() {
    setMobileRoute(null);
  }
  function navigateSidebar(group: string | null) {
    setExpanded({ route: routeKey, group });
    closeMobile();
  }
  return (
    <div
      className="mi-workspace workspace-layout"
      data-workspace-role={user.role.toLowerCase()}
      data-workspace-theme={theme}
      data-bs-theme={theme === "dark" ? "dark" : "light"}
    >
      <header className="workspace-headbar">
        <div className="flex min-w-0 items-center gap-2">
          <button
            ref={menuTrigger}
            type="button"
            className="btn btn-outline-secondary btn-sm workspace-menu-toggle"
            aria-expanded={mobileOpen}
            aria-controls={navId}
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            onClick={() => setMobileRoute(mobileOpen ? null : routeKey)}
          >
            <i
              className={`fa-solid ${mobileOpen ? "fa-xmark" : "fa-bars"}`}
              aria-hidden="true"
            />
          </button>
          <Link
            href={config.home}
            className="workspace-mobile-brand"
            onClick={closeMobile}
          >
            <BrandLogo theme={theme === "dark" ? "dark" : "light"} />
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            className="workspace-notification"
            href="/notifikasi"
            aria-label={
              user.unread
                ? user.unread + " notifikasi belum dibaca"
                : "Notifikasi"
            }
            onClick={closeMobile}
          >
            <i className="fa-regular fa-bell" aria-hidden="true" />
            {user.unread > 0 && (
              <span className="workspace-notification-count">
                {user.unread > 99 ? "99+" : user.unread}
              </span>
            )}
          </Link>
          <AccountMenu
            key={routeKey}
            user={user}
            onNavigate={closeMobile}
            theme={theme}
            onThemeChange={onThemeChange}
          />
        </div>
      </header>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden={!mobileOpen}
        aria-label="Tutup navigasi"
        className={`workspace-mobile-backdrop ${mobileOpen ? "is-open" : ""}`}
        onClick={() => {
          closeMobile();
          menuTrigger.current?.focus();
        }}
      />
      <aside
        id={navId}
        className={`workspace-sidebar workspace-sidebar-modern ${mobileOpen ? "is-open" : ""}`}
      >
        <Link href={config.home} className="workspace-desktop-brand">
          <BrandLogo theme="dark" />
        </Link>
        <div className="workspace-role-label">
          {user.role === "ADMIN"
            ? "Administrasi"
            : user.role === "TEACHER"
              ? "Ruang guru"
              : "Ruang belajar"}
        </div>
        <nav
          className="nav flex-column workspace-nav"
          aria-label={`Navigasi ${config.title.toLowerCase()}`}
        >
          {config.navigation.map((entry) =>
            isGroup(entry) ? (
              <SidebarGroup
                key={entry.label}
                group={entry}
                activeHref={active?.href}
                open={openGroup === entry.label}
                onToggle={() => toggleGroup(entry.label)}
                onNavigate={() => navigateSidebar(entry.label)}
              />
            ) : (
              <SidebarLink
                key={entry.href}
                item={entry}
                activeHref={active?.href}
                onNavigate={() => navigateSidebar(null)}
              />
            ),
          )}
        </nav>
      </aside>
      <main
        className={`workspace-main ${user.role === "ADMIN" ? "admin-main" : ""}`}
      >
        {children}
      </main>
    </div>
  );
}

export function AppShell({
  user,
  header,
  footer,
  children,
  initialTheme,
}: {
  user: WorkspaceUser | null;
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
  initialTheme: WorkspaceTheme;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [theme, setTheme] = useState(initialTheme);
  function changeTheme(value: WorkspaceTheme) {
    setTheme(value);
    document.cookie = workspaceThemeCookie(
      value,
      window.location.protocol === "https:",
    );
  }
  if (
    pathname.includes("/kerjakan") ||
    (pathname.startsWith("/admin") && user?.role !== "ADMIN")
  )
    return <main className="min-h-screen bg-white">{children}</main>;
  if (user && workspaceRoute(user.role, pathname))
    return (
      <WorkspaceLayout
        key={user.role}
        user={user}
        pathname={pathname}
        tab={search.get("tab")}
        theme={theme}
        onThemeChange={changeTheme}
      >
        {children}
      </WorkspaceLayout>
    );
  return (
    <>
      <div>{header}</div>
      <main>{children}</main>
      <div>{footer}</div>
    </>
  );
}

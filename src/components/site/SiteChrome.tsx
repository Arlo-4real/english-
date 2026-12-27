import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const NAV = [
  { to: "/dashboard", label: "Кабинет" },
  { to: "/practice", label: "Практика" },
  { to: "/learn", label: "English Learning" },
  { to: "/progress", label: "Прогресс" },
  { to: "/resources", label: "Ресурсы" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header sticky top-3 z-40">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-baseline gap-2" onClick={() => setOpen(false)}>
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-sm">
            B
          </span>
          <span className="font-display text-xl font-semibold text-primary">BandPilot</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">IELTS Practice Lab</span>
        </Link>
        <nav aria-label="Основная навигация" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="btn btn-ghost text-sm"
              activeProps={{ className: "bg-white/80 shadow-sm" }}
            >
              {n.label}
            </Link>
          ))}
          <Link to="/practice/reading" className="btn btn-primary ml-2 text-sm">
            Начать пробный тест
          </Link>
        </nav>
        <button
          className="btn btn-ghost md:hidden"
          aria-label={open ? "Закрыть меню" : "Открыть меню"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <nav
          aria-label="Мобильная навигация"
          className="border-t border-white/60 px-4 pb-4 pt-2 md:hidden"
        >
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              className="block rounded-md px-2 py-3 font-medium hover:bg-secondary"
            >
              {n.label}
            </Link>
          ))}
          <Link
            to="/practice/reading"
            onClick={() => setOpen(false)}
            className="btn btn-primary mt-2 w-full"
          >
            Начать пробный тест
          </Link>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer mt-24 border-t">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-muted-foreground md:grid-cols-[2fr_1fr]">
        <div>
          <p className="font-display text-base text-foreground">BandPilot — IELTS Practice Lab</p>
          <p className="mt-2 max-w-xl">
            Независимый инструмент подготовки. Не связан с IELTS, British Council, IDP или Cambridge
            University Press &amp; Assessment. Все задания — оригинальные неофициальные материалы;
            результаты — точность практики, а не официальные баллы.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Link to="/resources" className="hover:text-foreground">
            Официальные бесплатные материалы
          </Link>
          <Link to="/progress" className="hover:text-foreground">
            Мой прогресс
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-semibold md:text-4xl">{title}</h1>
      {children && <div className="mt-3 max-w-2xl text-muted-foreground">{children}</div>}
    </div>
  );
}

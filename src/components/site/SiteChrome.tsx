import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, Moon, Sun, ArrowUpRight } from "lucide-react";
const NAV = [
  ["/learn", "Обучение"],
  ["/practice", "IELTS и SAT"],
  ["/dashboard", "Кабинет"],
  ["/progress", "Прогресс"],
  ["/resources", "Ресурсы"],
] as const;
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setReady(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  function theme() {
    document.documentElement.classList.toggle("dark", !dark);
    setDark(!dark);
    try {
      localStorage.setItem("bandpilot.theme", dark ? "light" : "dark");
    } catch {
      /* in-memory theme */
    }
  }
  return (
    <>
      <a className="sr-only focus:not-sr-only" href="#main">
        К содержимому
      </a>
      <header
        className="site-header"
        data-ready={ready}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        <div className="spread">
          <Link to="/" className="brand" onClick={() => setOpen(false)}>
            <img src="/mark.svg" alt="" width="38" height="38" />
            BandPilot
          </Link>
          <nav className="hidden lg:flex" aria-label="Основная навигация">
            {NAV.map(([to, name]) => (
              <Link key={to} to={to} className="navlink">
                {name}
              </Link>
            ))}
          </nav>
          <div className="row">
            <button
              className="circle"
              onClick={theme}
              aria-label={dark ? "Светлая тема" : "Тёмная тема"}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <Link
              to="/learn"
              className="btn btn-primary hidden sm:inline-flex"
              onClick={() => setOpen(false)}
            >
              К урокам <ArrowUpRight />
            </Link>
            <button
              className="circle lg:hidden"
              aria-expanded={open}
              aria-label={open ? "Закрыть меню" : "Открыть меню"}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {open && (
          <nav aria-label="Мобильная навигация" className="mt-2 grid lg:hidden">
            {NAV.map(([to, name]) => (
              <Link key={to} className="navlink" to={to} onClick={() => setOpen(false)}>
                {name}
              </Link>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}
export function SiteFooter() {
  return (
    <footer className="site-footer mt-12 border-t">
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
      <h1 className="mt-2 font-semibold">{title}</h1>
      {children && <div className="mt-3 max-w-2xl text-muted-foreground">{children}</div>}
    </div>
  );
}

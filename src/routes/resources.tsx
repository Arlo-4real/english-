import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";

export const Route = createFileRoute("/resources")({
  head: () => ({
    meta: [
      { title: "Официальные бесплатные материалы IELTS — BandPilot" },
      {
        name: "description",
        content: "Ссылки на официальные примеры тестов IELTS, British Council и Cambridge English.",
      },
      { property: "og:title", content: "Ресурсы IELTS — BandPilot" },
      { property: "og:description", content: "Официальные бесплатные материалы для подготовки." },
    ],
  }),
  component: Resources,
});

const LINKS = [
  [
    "IELTS.org — sample test questions",
    "https://ielts.org/take-a-test/preparation-resources/sample-test-questions",
    "Официальные примеры заданий и ответы.",
  ],
  [
    "British Council — IELTS practice",
    "https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-practice-tests",
    "Бесплатные практические тесты.",
  ],
  [
    "IDP IELTS — practice tests",
    "https://ielts.idp.com/prepare/article-ielts-practice-test",
    "Подготовительные материалы IDP.",
  ],
  [
    "Cambridge English — IELTS",
    "https://www.cambridgeenglish.org/exams-and-tests/ielts/preparation/",
    "Материалы Cambridge для подготовки.",
  ],
] as const;

function Resources() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <PageIntro eyebrow="Ресурсы" title="Официальные бесплатные материалы">
        BandPilot не связан с IELTS, British Council, IDP или Cambridge. Официальные тесты и ключи к
        ним — по ссылкам ниже.
      </PageIntro>
      <ul className="space-y-3">
        {LINKS.map(([t, href, d]) => (
          <li key={href} className="card-surface p-5">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-teal underline-offset-4 hover:underline"
            >
              {t} ↗
            </a>
            <p className="mt-1 text-sm text-muted-foreground">{d}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

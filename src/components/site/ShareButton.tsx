import { useState } from "react";
import { Share2 } from "lucide-react";

export function ShareButton() {
  const [status, setStatus] = useState("");
  async function share() {
    const url = window.location.origin;
    const data = {
      title: "BandPilot — IELTS Practice Lab",
      text: "Бесплатная практика IELTS Academic с разбором ответов",
      url,
    };
    try {
      if (navigator.share) {
        await navigator.share(data);
        setStatus("");
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("Ссылка скопирована");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      setStatus("Не удалось поделиться. Скопируйте адрес из строки браузера.");
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button className="btn btn-outline" onClick={share}>
        <Share2 size={16} aria-hidden /> Пригласить друга
      </button>
      <span role="status" className="text-sm text-muted-foreground">
        {status}
      </span>
    </div>
  );
}

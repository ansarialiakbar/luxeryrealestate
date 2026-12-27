"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "hero", label: "Tower" },
  { id: "listings", label: "Residences" },
  { id: "calculator", label: "Calculator" },
  { id: "neighborhood", label: "Map" },
];

export function ScrollProgressIndicator() {
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState("hero");

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setProgress(pct);

      let current = "hero";
      for (const sec of SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.45) {
            current = sec.id;
          }
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <aside
      aria-label="Scroll progress"
      className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex lg:right-5"
    >
      <div className="relative h-28 w-[2px] bg-white/12 overflow-hidden">
        <div
          className="absolute inset-x-0 top-0 bg-[#D4AF6A] transition-all duration-150"
          style={{ height: `${Math.max(8, progress * 100)}%` }}
        />
      </div>
      <div className="flex flex-col items-center gap-2.5 pt-1">
        {SECTIONS.map((sec) => {
          const active = activeId === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => jumpTo(sec.id)}
              title={sec.label}
              aria-label={`Jump to ${sec.label}`}
              className={`h-1.5 w-1.5 transition-all duration-300 ${
                active
                  ? "scale-125 bg-[#D4AF6A] shadow-[0_0_8px_rgba(212,175,106,0.8)]"
                  : "bg-white/25 hover:bg-white/60"
              }`}
            />
          );
        })}
      </div>
    </aside>
  );
}

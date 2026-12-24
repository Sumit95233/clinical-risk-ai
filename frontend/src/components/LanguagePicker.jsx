import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Globe2, Loader2, Search } from "lucide-react";
import { useI18n } from "../context/useI18n";
import { getLanguageConfig, LANGUAGES } from "../data/languages";

const GROUP_ORDER = ["Popular", "India & South Asia", "World Languages"];

export default function LanguagePicker({ value, onChange }) {
  const { t, translating } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const current = getLanguageConfig(value);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? LANGUAGES.filter(
          (l) =>
            l.label.toLowerCase().includes(q) ||
            l.nativeName.toLowerCase().includes(q) ||
            l.code.toLowerCase().includes(q)
        )
      : LANGUAGES;

    return GROUP_ORDER.map((group) => ({
      group,
      items: filtered.filter((l) => l.group === group),
    })).filter((g) => g.items.length > 0);
  }, [query]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setQuery("");
          setOpen((v) => !v);
        }}
        title={t("lang.header")}
        className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-bold text-slate-100 transition hover:border-teal-400/40 hover:bg-white/[0.09]"
      >
        {translating ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" />
        ) : (
          <Globe2 className="h-3.5 w-3.5 text-teal-300" />
        )}
        <span className="max-w-[68px] truncate sm:max-w-[96px]">
          {translating ? t("lang.translating") : current.nativeName}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="fixed inset-x-3 top-14 z-50 w-auto overflow-hidden rounded-2xl border border-white/15 bg-[#071421]/95 shadow-2xl shadow-black/70 backdrop-blur-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72">
          <div className="border-b border-white/10 p-2.5">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-teal-300">
              {t("lang.header")}
            </p>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("lang.search")}
                className="w-full rounded-lg border border-white/10 bg-black/40 py-1.5 pl-8 pr-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-teal-400"
              />
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto p-1.5">
            {!grouped.length ? (
              <p className="px-3 py-6 text-center text-xs text-slate-400">
                No language matched &ldquo;{query}&rdquo;
              </p>
            ) : (
              grouped.map(({ group, items }) => (
                <div key={group} className="mb-1.5 last:mb-0">
                  <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {group}
                  </p>
                  {items.map((lang) => {
                    const active = lang.code === value;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => {
                          onChange(lang.code);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                          active
                            ? "bg-teal-500/20 text-white"
                            : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-bold">{lang.nativeName}</span>
                          <span className="ml-1.5 text-[10px] text-slate-400">
                            {lang.label}
                          </span>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-teal-300" />}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

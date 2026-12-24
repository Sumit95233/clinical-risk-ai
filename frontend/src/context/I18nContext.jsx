import { useCallback, useEffect, useRef, useState } from "react";
import { translateUiStrings } from "../api/client";
import { getLanguageConfig } from "../data/languages";
import { BASE_STRINGS, BUILTIN_PACKS } from "../data/uiStrings";
import { I18nContext } from "./useI18n";

const LANG_KEY = "clinical_risk_ai_lang";
const PACK_PREFIX = "clinical_risk_ai_i18n_v2_";
const RTL_CODES = new Set(["ar-SA", "ur-IN", "fa-IR", "he-IL"]);

// Auto-bundle all pre-generated native JSON locale packs as instant 0ms Vite chunks!
const LOCAL_PACK_LOADERS = import.meta.glob("../data/locales/*.json");

function readInitialLang() {
  try {
    return localStorage.getItem(LANG_KEY) || "en-IN";
  } catch {
    return "en-IN";
  }
}

function readCachedPack(code) {
  try {
    const raw = localStorage.getItem(PACK_PREFIX + code);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function saveCachedPack(code, pack) {
  try {
    localStorage.setItem(PACK_PREFIX + code, JSON.stringify(pack));
  } catch {
    // Ignore storage quota errors
  }
}

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(readInitialLang);
  const [pack, setPack] = useState(() => {
    const initial = readInitialLang();
    return BUILTIN_PACKS[initial] || readCachedPack(initial) || BASE_STRINGS;
  });
  const [translating, setTranslating] = useState(false);
  const reqIdRef = useRef(0);
  const memoryCacheRef = useRef(new Map());

  const isRtl = RTL_CODES.has(language);
  const langCfg = getLanguageConfig(language);

  useEffect(() => {
    document.documentElement.lang =
      language === "hinglish" || language === "auto" ? "en" : language;
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
  }, [language, isRtl]);

  const loadPack = useCallback(async (code) => {
    const myReqId = ++reqIdRef.current;

    // 1) Instant built-in packs (EN, HI, Hinglish, Auto)
    if (BUILTIN_PACKS[code]) {
      setPack(BUILTIN_PACKS[code]);
      setTranslating(false);
      return;
    }

    // 2) Instant in-memory cache
    const mem = memoryCacheRef.current.get(code);
    if (mem) {
      setPack(mem);
      setTranslating(false);
      return;
    }

    // 3) Instant pre-bundled native JSON chunk (~1-3ms, zero API call!)
    const loader = LOCAL_PACK_LOADERS[`../data/locales/${code}.json`];
    if (loader) {
      try {
        const mod = await loader();
        const data = mod.default || mod;
        if (reqIdRef.current !== myReqId) return;
        const merged = { ...BASE_STRINGS, ...data };
        memoryCacheRef.current.set(code, merged);
        saveCachedPack(code, merged);
        setPack(merged);
        setTranslating(false);
        return;
      } catch {
        // Fall through to localStorage / API fallback
      }
    }

    // 4) Instant localStorage cache
    const cached = readCachedPack(code);
    if (cached) {
      const merged = { ...BASE_STRINGS, ...cached };
      memoryCacheRef.current.set(code, merged);
      setPack(merged);
      setTranslating(false);
      return;
    }

    // 5) Rare tail language fallback -> cached backend Gemini API
    setTranslating(true);
    try {
      const res = await translateUiStrings(code, BASE_STRINGS);
      if (reqIdRef.current !== myReqId) return;
      const merged = { ...BASE_STRINGS, ...(res.translations || {}) };
      memoryCacheRef.current.set(code, merged);
      saveCachedPack(code, merged);
      setPack(merged);
    } catch {
      if (reqIdRef.current === myReqId) setPack(BASE_STRINGS);
    } finally {
      if (reqIdRef.current === myReqId) setTranslating(false);
    }
  }, []);

  useEffect(() => {
    const initial = readInitialLang();
    if (BUILTIN_PACKS[initial]) return;
    const loader = LOCAL_PACK_LOADERS[`../data/locales/${initial}.json`];
    if (loader) {
      let active = true;
      loader()
        .then((mod) => {
          if (!active) return;
          const merged = { ...BASE_STRINGS, ...(mod.default || mod) };
          memoryCacheRef.current.set(initial, merged);
          setPack(merged);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }
    if (readCachedPack(initial)) return;
    let active = true;
    translateUiStrings(initial, BASE_STRINGS)
      .then((res) => {
        if (!active) return;
        const merged = { ...BASE_STRINGS, ...(res.translations || {}) };
        memoryCacheRef.current.set(initial, merged);
        saveCachedPack(initial, merged);
        setPack(merged);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback(
    (code) => {
      setLanguageState(code);
      try {
        localStorage.setItem(LANG_KEY, code);
      } catch {
        // ignore
      }
      loadPack(code);
    },
    [loadPack]
  );

  const t = useCallback(
    (key, fallback) => pack[key] || BASE_STRINGS[key] || fallback || key,
    [pack]
  );

  return (
    <I18nContext.Provider
      value={{ language, setLanguage, langCfg, t, translating, isRtl }}
    >
      {children}
    </I18nContext.Provider>
  );
}

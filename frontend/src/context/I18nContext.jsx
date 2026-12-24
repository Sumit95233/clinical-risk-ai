import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { translateUiStrings } from "../api/client";
import { getLanguageConfig } from "../data/languages";
import { BASE_STRINGS, BUILTIN_PACKS } from "../data/uiStrings";

const LANG_KEY = "clinical_risk_ai_lang";
const PACK_PREFIX = "clinical_risk_ai_i18n_v1_";
const RTL_CODES = new Set(["ar-SA", "ur-IN", "fa-IR", "he-IL"]);

const I18nContext = createContext(null);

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
    // Ignore quota errors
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

  const isRtl = RTL_CODES.has(language);
  const langCfg = getLanguageConfig(language);

  useEffect(() => {
    document.documentElement.lang =
      language === "hinglish" || language === "auto" ? "en" : language;
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
  }, [language, isRtl]);

  const fetchAndApplyPack = useCallback((code) => {
    const myReqId = ++reqIdRef.current;

    if (BUILTIN_PACKS[code]) {
      setPack(BUILTIN_PACKS[code]);
      setTranslating(false);
      return;
    }

    const cached = readCachedPack(code);
    if (cached) {
      setPack({ ...BASE_STRINGS, ...cached });
      setTranslating(false);
      return;
    }

    setTranslating(true);
    translateUiStrings(code, BASE_STRINGS)
      .then((res) => {
        if (reqIdRef.current !== myReqId) return;
        const merged = { ...BASE_STRINGS, ...(res.translations || {}) };
        setPack(merged);
        saveCachedPack(code, merged);
      })
      .catch(() => {
        if (reqIdRef.current === myReqId) setPack(BASE_STRINGS);
      })
      .finally(() => {
        if (reqIdRef.current === myReqId) setTranslating(false);
      });
  }, []);

  // Fetch initial non-builtin language on mount if not cached
  useEffect(() => {
    const initial = readInitialLang();
    if (BUILTIN_PACKS[initial] || readCachedPack(initial)) return;
    let active = true;
    const myReqId = ++reqIdRef.current;
    translateUiStrings(initial, BASE_STRINGS)
      .then((res) => {
        if (!active || reqIdRef.current !== myReqId) return;
        const merged = { ...BASE_STRINGS, ...(res.translations || {}) };
        setPack(merged);
        saveCachedPack(initial, merged);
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
      fetchAndApplyPack(code);
    },
    [fetchAndApplyPack]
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

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

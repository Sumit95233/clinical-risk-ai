import { useState } from "react";
import { Loader2, LogOut, Save, User, X } from "lucide-react";
import { updateMe } from "../api/client";
import { useI18n } from "../context/useI18n";

export default function ProfileModal({ user, onClose, onUpdated, onLogout }) {
  const { t } = useI18n();
  const [name, setName] = useState(user?.name || "");
  const [age, setAge] = useState(user?.age ?? "");
  const [sex, setSex] = useState(user?.sex || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const updated = await updateMe({
        name: name.trim(),
        age: age === "" ? null : Number(age),
        sex: sex || null,
      });
      onUpdated(updated);
      setSaved(true);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md">
      <div className="dark-glass max-h-[90dvh] w-full max-w-md animate-fade-up overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-teal-400/25 bg-teal-500/15 text-teal-300">
              <User className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-white">{t("prof.title")}</h3>
              <p className="text-xs text-slate-400">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-300">
              {t("prof.name")}
            </span>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="auth-input w-full rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-300">
                {t("prof.age")}
              </span>
              <input
                type="number"
                min={1}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Optional"
                className="auth-input w-full rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-300">
                {t("prof.sex")}
              </span>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-black/35 px-3 py-2.5 text-sm text-white outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-400/15"
              >
                <option value="" className="bg-slate-900">Not set</option>
                <option value="male" className="bg-slate-900">Male</option>
                <option value="female" className="bg-slate-900">Female</option>
                <option value="other" className="bg-slate-900">Other</option>
              </select>
            </label>
          </div>

          {error && <p className="text-xs font-medium text-rose-300">{error}</p>}
          {saved && (
            <p className="text-xs font-medium text-emerald-300">
              {t("prof.saved")}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t("nav.signOut")}
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {t("prof.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

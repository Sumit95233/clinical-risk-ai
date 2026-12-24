import { useState } from "react";
import { AlertTriangle, Loader2, UserPlus, X } from "lucide-react";
import { createFamilyMember, updateFamilyMember } from "../api/client";

const RELATIONS = [
  "Self",
  "Mother",
  "Father",
  "Spouse",
  "Son",
  "Daughter",
  "Brother",
  "Sister",
  "Grandparent",
  "Other",
];

const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function FamilyMemberModal({
  member = null,
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(member?.id);
  const [name, setName] = useState(member?.name || "");
  const [relation, setRelation] = useState(member?.relation || "Father");
  const [age, setAge] = useState(member?.age ? String(member.age) : "");
  const [sex, setSex] = useState(member?.sex || "male");
  const [bloodGroup, setBloodGroup] = useState(member?.blood_group || "");
  const [notes, setNotes] = useState(member?.notes || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const numericAge = Number(age);
    if (!name.trim() || name.trim().length < 2) {
      setError("Please enter a valid name (minimum 2 characters).");
      return;
    }
    if (!Number.isFinite(numericAge) || numericAge < 1 || numericAge > 120) {
      setError("Please enter a valid age between 1 and 120.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        relation: relation.trim() || "Family",
        age: Math.round(numericAge),
        sex,
        blood_group: bloodGroup || null,
        notes: notes.trim(),
      };
      const saved = isEdit
        ? await updateFamilyMember(member.id, payload)
        : await createFamilyMember(payload);
      onSaved(saved);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((d) => d.msg).join(" | ")
          : "Could not save family member. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="dark-glass relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl p-5 sm:p-6 animate-fade-up">
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/70 to-transparent" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-300 via-cyan-300 to-[#fda88a] text-slate-950 shadow-[0_0_24px_rgba(94,234,212,0.35)]">
              <UserPlus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {isEdit ? "Edit Family Member" : "Add Family Member"}
              </h2>
              <p className="text-xs text-slate-400">
                Save reports, ML risk assessments &amp; precautions under their profile.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:bg-white/[0.1] hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-200">
              Full Name *
            </span>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rajesh Kumar / Maa"
              className="auth-input w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-300/80 focus:ring-4 focus:ring-teal-400/15"
            />
          </label>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-200">
              Relation
            </span>
            <div className="flex flex-wrap gap-1.5">
              {RELATIONS.map((rel) => {
                const active = relation === rel;
                return (
                  <button
                    key={rel}
                    type="button"
                    onClick={() => setRelation(rel)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "border-teal-300/50 bg-teal-400/20 text-teal-100"
                        : "border-white/10 bg-white/[0.04] text-slate-400 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {rel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-200">
                Age *
              </span>
              <input
                type="number"
                required
                min={1}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 58"
                className="auth-input w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-300/80 focus:ring-4 focus:ring-teal-400/15"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-200">
                Sex *
              </span>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2.5 text-sm text-white outline-none transition focus:border-teal-300/80 focus:ring-4 focus:ring-teal-400/15"
              >
                <option value="male" className="bg-slate-900">Male</option>
                <option value="female" className="bg-slate-900">Female</option>
                <option value="other" className="bg-slate-900">Other</option>
              </select>
            </label>

            <label className="col-span-2 block sm:col-span-1">
              <span className="mb-1.5 block text-xs font-semibold text-slate-200">
                Blood Group
              </span>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2.5 text-sm text-white outline-none transition focus:border-teal-300/80 focus:ring-4 focus:ring-teal-400/15"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg || "none"} value={bg} className="bg-slate-900">
                    {bg || "Unknown"}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-200">
              Existing Conditions / Allergies <span className="font-normal text-slate-500">(optional)</span>
            </span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Type 2 Diabetes, High BP, Penicillin allergy"
              className="auth-input w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-teal-300/80 focus:ring-4 focus:ring-teal-400/15"
            />
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.09] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-shimmer relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#f8f4f0] via-[#b8f7ec] to-teal-300 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-[0_10px_28px_-8px_rgba(153,246,228,0.45)] transition hover:brightness-105 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isEdit ? "Save Changes" : "Save Family Member"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

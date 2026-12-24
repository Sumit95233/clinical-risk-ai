import { useState } from "react";
import { UserPlus, Users } from "lucide-react";
import FamilyMemberModal from "./FamilyMemberModal";

export default function FamilyMemberPicker({
  members = [],
  selectedId = null,
  onChange,
  onMemberAdded,
  label = "Save record for",
}) {
  const [showAdd, setShowAdd] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
        <Users className="h-3.5 w-3.5 text-teal-300" />
        {label}:
      </span>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(null)}
          className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
            selectedId === null
              ? "border-teal-300/50 bg-teal-400/20 text-teal-100"
              : "border-white/10 bg-white/[0.04] text-slate-400 hover:border-white/25 hover:text-white"
          }`}
        >
          General / Unassigned
        </button>

        {members.map((m) => {
          const active = Number(selectedId) === Number(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange(m.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                active
                  ? "border-[#fda88a]/55 bg-gradient-to-r from-teal-400/25 to-[#fb9276]/20 text-white shadow-[0_0_16px_rgba(45,212,191,0.18)]"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-teal-300/35 hover:text-white"
              }`}
            >
              <span>{m.name}</span>
              <span className="text-[10px] font-normal text-slate-400">
                {m.age}y
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-teal-400/40 bg-teal-500/[0.07] px-2.5 py-1 text-[11px] font-bold text-teal-200 transition hover:border-teal-300 hover:bg-teal-500/15"
        >
          <UserPlus className="h-3 w-3" />
          Add Member
        </button>
      </div>

      {showAdd && (
        <FamilyMemberModal
          onClose={() => setShowAdd(false)}
          onSaved={(saved) => {
            setShowAdd(false);
            onMemberAdded?.(saved);
            onChange(saved.id);
          }}
        />
      )}
    </div>
  );
}

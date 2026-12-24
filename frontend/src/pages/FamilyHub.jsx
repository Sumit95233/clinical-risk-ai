import { useEffect, useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Droplets,
  Edit3,
  FileSearch,
  Heart,
  HeartPulse,
  Loader2,
  Mic,
  PhoneCall,
  Pill,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  assignHistoryMember,
  assignReportMember,
  deleteFamilyMember,
  getFamilyOverview,
  getHistory,
  getReportHistory,
} from "../api/client";
import ClinicalReportCard from "../components/ClinicalReportCard";
import FamilyMemberModal from "../components/FamilyMemberModal";
import ShapChart from "../components/ShapChart";

const SEVERITY_META = {
  emergency: {
    label: "Critical · Emergency",
    badge: "border-rose-400/55 bg-rose-500/20 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.3)]",
    ring: "border-rose-400/45 shadow-[0_24px_60px_-20px_rgba(244,63,94,0.32)]",
    glow: "bg-rose-500/20",
    rim: "via-rose-400/80",
    avatar: "from-rose-400 to-[#fda88a]",
    icon: AlertOctagon,
  },
  urgent: {
    label: "Serious · High Risk",
    badge: "border-orange-400/45 bg-orange-500/18 text-orange-100",
    ring: "border-orange-400/35 shadow-[0_24px_60px_-20px_rgba(251,146,60,0.25)]",
    glow: "bg-orange-400/16",
    rim: "via-orange-300/75",
    avatar: "from-[#fb9276] to-amber-300",
    icon: ShieldAlert,
  },
  soon: {
    label: "Review Soon · Moderate",
    badge: "border-amber-400/40 bg-amber-500/15 text-amber-100",
    ring: "border-amber-400/25",
    glow: "bg-amber-400/14",
    rim: "via-amber-300/60",
    avatar: "from-amber-300 to-cyan-200",
    icon: AlertTriangle,
  },
  routine: {
    label: "Stable · Routine",
    badge: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
    ring: "border-white/10",
    glow: "bg-teal-400/12",
    rim: "via-teal-300/55",
    avatar: "from-teal-300 to-emerald-300",
    icon: ShieldCheck,
  },
  none: {
    label: "No Checks Yet",
    badge: "border-white/15 bg-white/[0.05] text-slate-300",
    ring: "border-white/10",
    glow: "bg-sky-400/10",
    rim: "via-white/30",
    avatar: "from-slate-300 to-cyan-200",
    icon: Users,
  },
};

const DISEASE_STYLE = {
  heart: { label: "Heart", icon: Heart, bar: "from-[#fb9276] to-rose-400", text: "text-[#fed7c5]" },
  diabetes: { label: "Diabetes", icon: Droplets, bar: "from-sky-400 to-cyan-300", text: "text-sky-200" },
  kidney: { label: "Kidney", icon: Activity, bar: "from-teal-300 to-emerald-300", text: "text-teal-200" },
};

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "F"
  );
}

function formatDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function FamilyHub({
  language = "en-IN",
  onMembersChanged,
  onStartAction,
}) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // all | attention | routine | empty
  const [expandedId, setExpandedId] = useState(null);
  const [expandedReportId, setExpandedReportId] = useState(null);
  const [expandedPredId, setExpandedPredId] = useState(null);
  const [modalMember, setModalMember] = useState(undefined); // undefined = closed, null = add, obj = edit
  const [deletingId, setDeletingId] = useState(null);
  const [showUnassigned, setShowUnassigned] = useState(false);
  const [unassignedReports, setUnassignedReports] = useState([]);
  const [unassignedPreds, setUnassignedPreds] = useState([]);
  const [assignBusyKey, setAssignBusyKey] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const data = await getFamilyOverview();
      setOverview(data);
      onMembersChanged?.(data.members);
      // Auto-expand the highest-severity member on first load if someone is serious
      if (expandedId === null && data.members.length > 0 && data.members[0].severity_rank >= 3) {
        setExpandedId(data.members[0].id);
      }
    } catch {
      setError("Could not load Family Health Vault. Please check API connection.");
    } finally {
      setLoading(false);
    }
  }

  async function loadUnassigned() {
    try {
      const [reports, preds] = await Promise.all([
        getReportHistory(50),
        getHistory("", 50),
      ]);
      setUnassignedReports(reports.filter((r) => r.family_member_id == null));
      setUnassignedPreds(preds.filter((p) => p.family_member_id == null));
    } catch {
      // Ignore silently — user can retry
    }
  }

  useEffect(() => {
    let active = true;
    getFamilyOverview()
      .then((data) => {
        if (!active) return;
        setOverview(data);
        onMembersChanged?.(data.members);
        if (data.members.length > 0 && data.members[0].severity_rank >= 3) {
          setExpandedId(data.members[0].id);
        }
      })
      .catch(() => {
        if (active) setError("Could not load Family Health Vault. Please check API connection.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleDelete(member) {
    setDeletingId(member.id);
    try {
      await deleteFamilyMember(member.id);
      if (expandedId === member.id) setExpandedId(null);
      await refresh();
      if (showUnassigned) await loadUnassigned();
    } catch {
      setError(`Could not remove ${member.name}.`);
    } finally {
      setDeletingId(null);
    }
  }

  async function handleAssignReport(reportId, targetMemberId) {
    const key = `r-${reportId}`;
    setAssignBusyKey(key);
    try {
      await assignReportMember(reportId, targetMemberId ? Number(targetMemberId) : null);
      await refresh();
      if (showUnassigned) await loadUnassigned();
    } catch {
      setError("Failed to assign report to family member.");
    } finally {
      setAssignBusyKey("");
    }
  }

  async function handleAssignPred(predId, targetMemberId) {
    const key = `p-${predId}`;
    setAssignBusyKey(key);
    try {
      await assignHistoryMember(predId, targetMemberId ? Number(targetMemberId) : null);
      await refresh();
      if (showUnassigned) await loadUnassigned();
    } catch {
      setError("Failed to assign prediction to family member.");
    } finally {
      setAssignBusyKey("");
    }
  }

  const members = overview?.members || [];
  const criticalMembers = members.filter((m) => m.severity_rank >= 3);
  const unassignedTotal =
    (overview?.unassigned_reports_count || 0) +
    (overview?.unassigned_predictions_count || 0);

  const filteredMembers = members.filter((m) => {
    if (filter === "attention" && !m.needs_attention) return false;
    if (filter === "routine" && m.severity_level !== "routine") return false;
    if (filter === "empty" && m.severity_level !== "none") return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.relation.toLowerCase().includes(q) ||
      (m.notes || "").toLowerCase().includes(q) ||
      (m.latest_headline || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-fade-up">
      {/* HERO HEADER */}
      <section className="dark-glass relative overflow-hidden rounded-3xl p-4 sm:rounded-[28px] sm:p-8">
        <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#fed7c5]/60 to-transparent" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-400/18 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-[#fb9276]/12 blur-[120px]" />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-500/10 px-3 py-1 text-[11px] font-bold text-teal-200">
              <HeartPulse className="h-3.5 w-3.5 text-[#fda88a]" />
              Family Health Vault · Priority Triage
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Your entire family,{" "}
              <span className="font-editorial bg-gradient-to-r from-[#fed7c5] via-[#99f6e4] to-cyan-200 bg-clip-text text-[32px] font-normal italic tracking-normal text-transparent sm:text-[46px]">
                protected in one view.
              </span>
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Save reports, ML risk assessments &amp; doctor-ready precautions under each family
              member&apos;s name, age &amp; sex. Anyone with high risk or urgent findings
              automatically floats right to the top.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.09]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setModalMember(null)}
              className="btn-shimmer relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#f8f4f0] via-[#b8f7ec] to-teal-300 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-[0_12px_30px_-8px_rgba(153,246,228,0.48)] transition hover:brightness-105 sm:text-sm"
            >
              <UserPlus className="h-4 w-4" />
              Add Family Member
            </button>
          </div>
        </div>

        {/* Summary KPI Ribbon */}
        <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
            <p className="text-[11px] font-medium text-slate-400">Family Members</p>
            <p className="mt-1 text-2xl font-extrabold text-white">
              {overview?.total_members ?? 0}
            </p>
          </div>
          <div
            className={`rounded-2xl border p-4 backdrop-blur ${
              (overview?.critical_count || 0) > 0
                ? "border-rose-400/40 bg-rose-500/12"
                : "border-white/10 bg-black/30"
            }`}
          >
            <p className="text-[11px] font-medium text-rose-200/80">Serious / High Risk</p>
            <p className="mt-1 text-2xl font-extrabold text-rose-300">
              {overview?.critical_count ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
            <p className="text-[11px] font-medium text-slate-400">Total Reports</p>
            <p className="mt-1 text-2xl font-extrabold text-teal-300">
              {overview?.total_reports ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
            <p className="text-[11px] font-medium text-slate-400">ML Assessments</p>
            <p className="mt-1 text-2xl font-extrabold text-sky-300">
              {overview?.total_predictions ?? 0}
            </p>
          </div>
        </div>
      </section>

      {/* PRIORITY SERIOUS / URGENT TRIAGE ALERT BANNER */}
      {criticalMembers.length > 0 && (
        <section className="relative overflow-hidden rounded-3xl border border-rose-400/40 bg-gradient-to-r from-rose-500/18 via-orange-500/10 to-[#06131f]/80 p-5 shadow-[0_18px_50px_-20px_rgba(244,63,94,0.45)] backdrop-blur-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/40">
                <AlertOctagon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-rose-100 sm:text-base">
                  Priority Medical Attention Needed ({criticalMembers.length}{" "}
                  {criticalMembers.length === 1 ? "member" : "members"})
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-rose-100/85">
                  {criticalMembers
                    .map((m) => `${m.name} (${m.relation}, ${m.age}y)`)
                    .join(" · ")}{" "}
                  — review red flags, precautions, and consult a doctor promptly.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="tel:108"
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_0_20px_rgba(244,63,94,0.4)] transition hover:bg-rose-400"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Call 108
              </a>
              <a
                href="tel:112"
                className="rounded-xl border border-rose-400/40 bg-white/5 px-3 py-2 text-xs font-bold text-rose-100 transition hover:bg-white/10"
              >
                112
              </a>
            </div>
          </div>
        </section>
      )}

      {/* UNASSIGNED RECORDS QUICK-LINK BANNER */}
      {unassignedTotal > 0 && members.length > 0 && (
        <section className="dark-glass rounded-2xl p-4">
          <button
            type="button"
            onClick={() => {
              const next = !showUnassigned;
              setShowUnassigned(next);
              if (next) loadUnassigned();
            }}
            className="flex w-full items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 text-amber-200">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="font-bold text-white">
                  {unassignedTotal} unassigned{" "}
                  {unassignedTotal === 1 ? "record" : "records"} found
                </p>
                <p className="text-[11px] text-slate-400">
                  Link your older lab reports or ML assessments to any family member in 1 click.
                </p>
              </div>
            </div>
            {showUnassigned ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {showUnassigned && (
            <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
              {unassignedReports.map((r) => (
                <div
                  key={`ur-${r.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-white">
                      Report: {r.headline || r.file_name || r.user_message}
                    </p>
                    <p className="text-[10px] text-slate-400">{formatDate(r.created_at)}</p>
                  </div>
                  <select
                    disabled={assignBusyKey === `r-${r.id}`}
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleAssignReport(r.id, e.target.value);
                    }}
                    className="rounded-lg border border-teal-400/30 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-teal-100 outline-none"
                  >
                    <option value="">Assign to member...</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.relation}, {m.age}y)
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              {unassignedPreds.map((p) => (
                <div
                  key={`up-${p.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white">
                      ML Risk: {p.disease.toUpperCase()} —{" "}
                      {(p.risk_score * 100).toFixed(1)}% ({p.risk_tier})
                    </p>
                    <p className="text-[10px] text-slate-400">{formatDate(p.created_at)}</p>
                  </div>
                  <select
                    disabled={assignBusyKey === `p-${p.id}`}
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleAssignPred(p.id, e.target.value);
                    }}
                    className="rounded-lg border border-teal-400/30 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-teal-100 outline-none"
                  >
                    <option value="">Assign to member...</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.relation}, {m.age}y)
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* FILTER & SEARCH BAR */}
      {members.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {[
              { id: "all", label: `All (${members.length})` },
              { id: "attention", label: `Needs Attention (${overview?.attention_count || 0})` },
              { id: "routine", label: "Stable" },
              { id: "empty", label: "No Checks" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  filter === tab.id
                    ? "border-teal-300/45 bg-teal-400/20 text-white"
                    : "border-white/10 bg-white/[0.04] text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, relation, notes..."
              className="w-full rounded-xl border border-white/12 bg-black/35 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-teal-300/70"
            />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* LOADING STATE */}
      {loading && !overview && (
        <div className="dark-glass flex items-center justify-center gap-2 rounded-3xl py-16 text-sm text-teal-200">
          <Loader2 className="h-5 w-5 animate-spin text-teal-400" />
          Loading Family Health Vault...
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading && members.length === 0 && (
        <section className="dark-glass flex flex-col items-center rounded-3xl px-6 py-14 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-300/20 via-cyan-300/15 to-[#fb9276]/20 text-teal-200 ring-1 ring-teal-300/30">
            <Users className="h-8 w-8" />
          </span>
          <h2 className="mt-5 text-xl font-extrabold text-white">
            Start your Family Health Vault
          </h2>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
            Add your parents, spouse, kids, or yourself with Name, Age &amp; Sex. Every lab
            report, Voice Care check, and Heart / Diabetes / Kidney risk score gets tracked
            in one safe, organized place.
          </p>
          <button
            type="button"
            onClick={() => setModalMember(null)}
            className="btn-shimmer relative mt-6 inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#f8f4f0] via-[#b8f7ec] to-teal-300 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-[0_12px_32px_-8px_rgba(153,246,228,0.5)] transition hover:brightness-105"
          >
            <UserPlus className="h-4 w-4" />
            Add First Family Member
          </button>
        </section>
      )}

      {/* FAMILY MEMBERS PRIORITY LIST */}
      <div className="space-y-4">
        {filteredMembers.map((member) => {
          const meta = SEVERITY_META[member.severity_level] || SEVERITY_META.none;
          const SevIcon = meta.icon;
          const isOpen = expandedId === member.id;
          const riskKeys = Object.keys(member.latest_risks || {});

          return (
            <article
              key={member.id}
              className={`dark-glass relative overflow-hidden rounded-3xl border transition ${meta.ring}`}
            >
              <div className={`pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${meta.rim}`} />
              <div className={`pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full blur-3xl ${meta.glow}`} />

              <div className="relative p-4 sm:p-6">
                {/* Top Member Header Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-extrabold text-slate-950 shadow-lg ${meta.avatar}`}
                    >
                      {getInitials(member.name)}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-extrabold text-white">{member.name}</h3>
                        <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold text-slate-200">
                          {member.relation} · {member.age} yrs ·{" "}
                          {member.sex.charAt(0).toUpperCase() + member.sex.slice(1)}
                          {member.blood_group ? ` · ${member.blood_group}` : ""}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}
                        >
                          <SevIcon className="h-3 w-3" />
                          {meta.label}
                        </span>
                      </div>

                      {member.notes && (
                        <p className="mt-1 text-[11px] text-amber-200/85">
                          Notes / Allergies: {member.notes}
                        </p>
                      )}

                      {member.latest_headline ? (
                        <p className="mt-1.5 text-xs text-slate-200 sm:text-sm">
                          {member.latest_headline}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs text-slate-400">
                          No reports or ML checks linked yet — launch a quick check below.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quick Edit / Delete */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setModalMember(member)}
                      title="Edit member"
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-teal-300/40 hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === member.id}
                      onClick={() => {
                        if (window.confirm(`Remove ${member.name}? Their past reports will be kept as unassigned.`)) {
                          handleDelete(member);
                        }
                      }}
                      title="Remove member"
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200"
                    >
                      {deletingId === member.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Latest Disease Risk Mini-Bars */}
                {riskKeys.length > 0 && (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                    {["heart", "diabetes", "kidney"]
                      .filter((d) => member.latest_risks[d])
                      .map((d) => {
                        const snap = member.latest_risks[d];
                        const ds = DISEASE_STYLE[d];
                        const DIcon = ds.icon;
                        return (
                          <div
                            key={d}
                            className="rounded-xl border border-white/10 bg-black/30 p-3"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className={`inline-flex items-center gap-1.5 font-bold ${ds.text}`}>
                                <DIcon className="h-3.5 w-3.5" />
                                {ds.label}
                              </span>
                              <span className="font-extrabold text-white">
                                {snap.risk_percent}%{" "}
                                <span
                                  className={`text-[10px] font-bold ${
                                    snap.risk_tier === "High"
                                      ? "text-rose-300"
                                      : snap.risk_tier === "Moderate"
                                      ? "text-amber-300"
                                      : "text-emerald-300"
                                  }`}
                                >
                                  {snap.risk_tier}
                                </span>
                              </span>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${ds.bar}`}
                                style={{ width: `${Math.min(100, Math.max(4, snap.risk_percent))}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* Action Strip */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartAction?.("voice", member)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-teal-400/30 bg-teal-500/12 px-3 py-1.5 text-[11px] font-bold text-teal-100 transition hover:bg-teal-500/25"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      Voice Check
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartAction?.("chat", member)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/12 px-3 py-1.5 text-[11px] font-bold text-sky-100 transition hover:bg-sky-500/25"
                    >
                      <FileSearch className="h-3.5 w-3.5" />
                      New Report
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartAction?.("predict", member)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#fda88a]/35 bg-[#fb9276]/12 px-3 py-1.5 text-[11px] font-bold text-[#fed7c5] transition hover:bg-[#fb9276]/25"
                    >
                      <Activity className="h-3.5 w-3.5" />
                      Risk Check
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : member.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/[0.1]"
                  >
                    <span>
                      {isOpen
                        ? "Hide Details"
                        : `Risk Assessment, Precautions & Records (${member.report_count + member.prediction_count})`}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {/* EXPANDED COMPLETE CLINICAL CARE PLAN & RECORDS */}
                {isOpen && (
                  <div className="mt-5 space-y-5 border-t border-white/10 pt-5 animate-fade-up">
                    {/* Priority Red Flags */}
                    {member.red_flags?.length > 0 && (
                      <div className="rounded-2xl border border-rose-400/35 bg-rose-500/12 p-4">
                        <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-200">
                          <AlertOctagon className="h-4 w-4 text-rose-400" />
                          Urgent Red Flags — Go to Hospital Immediately If Present
                        </h4>
                        <ul className="mt-2.5 grid gap-1.5 text-xs text-rose-100 sm:grid-cols-2">
                          {member.red_flags.map((rf, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                              <span>{rf}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Precautions & Lifestyle Grid */}
                    {(member.precautions?.length > 0 || member.lifestyle_tips?.length > 0) && (
                      <div className="grid gap-4 md:grid-cols-2">
                        {member.precautions?.length > 0 && (
                          <div className="rounded-2xl border border-teal-400/25 bg-teal-500/[0.07] p-4">
                            <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-200">
                              <ShieldCheck className="h-4 w-4 text-teal-300" />
                              Key Precautions &amp; Next Steps
                            </h4>
                            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-200">
                              {member.precautions.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-300" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {member.lifestyle_tips?.length > 0 && (
                          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/[0.07] p-4">
                            <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-200">
                              <HeartPulse className="h-4 w-4 text-sky-300" />
                              Daily Care &amp; Lifestyle Tips
                            </h4>
                            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-200">
                              {member.lifestyle_tips.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-300" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Medication Guidance & Specialists */}
                    {(member.medication_guidance?.length > 0 ||
                      member.recommended_tests?.length > 0 ||
                      member.recommended_specialists?.length > 0) && (
                      <div className="grid gap-4 md:grid-cols-2">
                        {member.medication_guidance?.length > 0 && (
                          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                            <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-200">
                              <Pill className="h-4 w-4 text-amber-300" />
                              Medication Guidance (Educational)
                            </h4>
                            <div className="mt-2.5 space-y-2">
                              {member.medication_guidance.map((med, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-white">{med.name}</span>
                                    <span
                                      className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${
                                        med.rx_required
                                          ? "border-rose-400/35 bg-rose-500/15 text-rose-200"
                                          : "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                                      }`}
                                    >
                                      {med.rx_required ? "Rx Class" : "OTC / Supportive"}
                                    </span>
                                  </div>
                                  <p className="mt-1 text-[11px] text-slate-300">{med.purpose}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {(member.recommended_tests?.length > 0 ||
                          member.recommended_specialists?.length > 0) && (
                          <div className="space-y-3 rounded-2xl border border-white/10 bg-black/30 p-4">
                            {member.recommended_specialists?.length > 0 && (
                              <div>
                                <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cyan-200">
                                  <Stethoscope className="h-4 w-4 text-cyan-300" />
                                  Recommended Specialists
                                </h4>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {member.recommended_specialists.map((sp, i) => (
                                    <span
                                      key={i}
                                      className="rounded-full border border-cyan-400/30 bg-cyan-500/12 px-2.5 py-1 text-[11px] font-semibold text-cyan-100"
                                    >
                                      {sp}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {member.recommended_tests?.length > 0 && (
                              <div>
                                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                                  Follow-Up Tests to Discuss
                                </h4>
                                <ul className="mt-2 space-y-1 text-xs text-slate-300">
                                  {member.recommended_tests.map((test, i) => (
                                    <li key={i} className="flex items-start gap-2">
                                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                                      <span>{test}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Linked Clinical Reports */}
                    {member.recent_reports?.length > 0 && (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                          Saved Lab Reports ({member.recent_reports.length})
                        </h4>
                        {member.recent_reports.map((rep) => {
                          const repOpen = expandedReportId === rep.id;
                          return (
                            <div
                              key={rep.id}
                              className="rounded-2xl border border-white/10 bg-black/30 p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedReportId(repOpen ? null : rep.id)
                                  }
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <p className="truncate text-xs font-bold text-white sm:text-sm">
                                    {rep.headline || rep.file_name || rep.user_message}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {formatDate(rep.created_at)} · Urgency:{" "}
                                    <span className="font-semibold uppercase text-slate-200">
                                      {rep.urgency_level}
                                    </span>
                                  </p>
                                </button>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleAssignReport(rep.id, null)}
                                    className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] text-slate-400 hover:text-rose-200"
                                  >
                                    Unlink
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedReportId(repOpen ? null : rep.id)
                                    }
                                    className="rounded-lg border border-teal-400/30 bg-teal-500/10 px-2.5 py-1 text-[10px] font-bold text-teal-200"
                                  >
                                    {repOpen ? "Hide Report" : "Open Full Report"}
                                  </button>
                                </div>
                              </div>

                              {repOpen && (
                                <div className="mt-4 min-w-0 overflow-hidden">
                                  <ClinicalReportCard
                                    data={{
                                      analysis_id: rep.id,
                                      file_name: rep.file_name,
                                      reply: rep.reply,
                                      extracted_symptoms: rep.extracted_symptoms,
                                      report_findings: rep.report_findings,
                                      ml_assessments: rep.ml_assessments,
                                      clinical_report: rep.clinical_report,
                                      model_used: rep.model_used,
                                    }}
                                    language={language}
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Linked ML Risk Predictions */}
                    {member.recent_predictions?.length > 0 && (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                          ML Risk Assessments ({member.recent_predictions.length})
                        </h4>
                        {member.recent_predictions.map((pred) => {
                          const pOpen = expandedPredId === pred.id;
                          return (
                            <div
                              key={pred.id}
                              className="rounded-2xl border border-white/10 bg-black/30 p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="text-xs font-bold text-white sm:text-sm">
                                    {pred.disease.toUpperCase()} Risk —{" "}
                                    <span>{pred.risk_percent}%</span>{" "}
                                    <span
                                      className={`ml-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                        pred.risk_tier === "High"
                                          ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
                                          : pred.risk_tier === "Moderate"
                                          ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
                                          : "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                                      }`}
                                    >
                                      {pred.risk_tier}
                                    </span>
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {formatDate(pred.created_at)} · {pred.model_name}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleAssignPred(pred.id, null)}
                                    className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] text-slate-400 hover:text-rose-200"
                                  >
                                    Unlink
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setExpandedPredId(pOpen ? null : pred.id)}
                                    className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-[10px] font-bold text-sky-200"
                                  >
                                    {pOpen ? "Hide SHAP" : "View SHAP"}
                                  </button>
                                </div>
                              </div>
                              {pOpen && (
                                <div className="mt-4">
                                  <ShapChart factors={pred.top_factors || []} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {member.report_count === 0 && member.prediction_count === 0 && (
                      <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-5 text-center text-xs text-slate-400">
                        No assessments saved under {member.name} yet. Tap{" "}
                        <strong className="text-teal-200">Voice Check</strong>,{" "}
                        <strong className="text-sky-200">New Report</strong>, or{" "}
                        <strong className="text-[#fed7c5]">Risk Check</strong> above to start!
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Add / Edit Family Member Modal */}
      {modalMember !== undefined && (
        <FamilyMemberModal
          member={modalMember}
          onClose={() => setModalMember(undefined)}
          onSaved={() => {
            setModalMember(undefined);
            refresh();
          }}
        />
      )}
    </div>
  );
}

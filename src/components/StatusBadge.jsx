const STYLE = {
  DIAJUKAN: "border border-amber-200 bg-amber-50 text-[#B45309]",
  DISETUJUI: "border border-emerald-200 bg-emerald-50 text-[#15803D]",
  DITOLAK: "border border-red-200 bg-[#FDF2F4] text-[#C8102E]",
  SELESAI: "border border-[#E2E8F0] bg-slate-100 text-[#475569]",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        STYLE[status] || "border border-[#E2E8F0] bg-slate-100 text-[#475569]"
      }`}
    >
      {status}
    </span>
  );
}

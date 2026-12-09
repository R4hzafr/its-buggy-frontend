const STYLE = {
  DIAJUKAN: "bg-amber-100 text-amber-800",
  DISETUJUI: "bg-emerald-100 text-emerald-800",
  DITOLAK: "bg-red-100 text-red-800",
  SELESAI: "bg-slate-200 text-slate-700",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        STYLE[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

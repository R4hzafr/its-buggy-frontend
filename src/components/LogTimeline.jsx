const fmt = (d) =>
  d
    ? new Date(d).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
    : "-";

export default function LogTimeline({ logs = [] }) {
  if (!logs.length) {
    return <p className="text-sm text-[#475569]">Belum ada riwayat transaksi.</p>;
  }

  // terbaru di atas
  const sorted = [...logs].sort(
    (a, b) => new Date(b.createdAt || b.waktu) - new Date(a.createdAt || a.waktu)
  );

  return (
    <ol className="relative ml-3 border-l-2 border-red-200">
      {sorted.map((log, i) => (
        <li key={log.id ?? i} className="mb-5 ml-5 last:mb-0">
          <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-[#C8102E] ring-4 ring-white" />
          <p className="text-sm font-semibold text-[#0F172A]">
            {log.aksi || log.status || "Perubahan"}
            {log.statusSebelum && log.statusSesudah && (
              <span className="ml-2 font-normal text-[#475569]">
                ({log.statusSebelum} → {log.statusSesudah})
              </span>
            )}
          </p>
          {log.keterangan && (
            <p className="text-sm text-[#475569]">{log.keterangan}</p>
          )}
          {log.slotSebelum != null && log.slotSesudah != null && (
            <p className="text-xs text-[#475569]">
              Slot: <strong className="text-[#0F172A]">{log.slotSebelum} → {log.slotSesudah}</strong>
            </p>
          )}
          <time className="text-xs text-slate-400">
            {fmt(log.createdAt || log.waktu)}
          </time>
        </li>
      ))}
    </ol>
  );
}

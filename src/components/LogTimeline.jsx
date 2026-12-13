const fmt = (d) =>
  d
    ? new Date(d).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
    : "-";

export default function LogTimeline({ logs = [] }) {
  if (!logs.length) {
    return <p className="text-sm text-slate-500">Belum ada riwayat transaksi.</p>;
  }

  // terbaru di atas
  const sorted = [...logs].sort(
    (a, b) => new Date(b.createdAt || b.waktu) - new Date(a.createdAt || a.waktu)
  );

  return (
    <ol className="relative ml-3 border-l-2 border-sky-200">
      {sorted.map((log, i) => (
        <li key={log.id ?? i} className="mb-5 ml-5">
          <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-sky-600" />
          <p className="text-sm font-semibold text-slate-800">
            {log.aksi || log.status || "Perubahan"}
            {log.statusSebelum && log.statusSesudah && (
              <span className="ml-2 font-normal text-slate-500">
                ({log.statusSebelum} → {log.statusSesudah})
              </span>
            )}
          </p>
          {log.keterangan && (
            <p className="text-sm text-slate-600">{log.keterangan}</p>
          )}
          {log.slotSebelum != null && log.slotSesudah != null ? (
            <p className="text-xs text-slate-500">
              Slot: {log.slotSebelum} → {log.slotSesudah}
            </p>
          ) : log.sisaSlotAkhir != null && (
            <p className="text-xs text-slate-500">
              Perubahan slot: {log.perubahanSlot > 0 ? `+${log.perubahanSlot}` : log.perubahanSlot ?? 0} · Sisa slot: {log.sisaSlotAkhir}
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

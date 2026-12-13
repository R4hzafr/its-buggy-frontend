import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, unwrap } from "../lib/api";
import StatusBadge from "../components/StatusBadge";

const REFRESH_MS = 5000;

function listFrom(body) {
  const value = unwrap(body);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
}

export default function DashboardPage() {
  const [buggyOptions, setBuggyOptions] = useState([]);
  const [buggyId, setBuggyId] = useState("");
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    let active = true;
    api("/options/buggy")
      .catch(() => api("/buggy/options"))
      .then((body) => {
        if (active) setBuggyOptions(listFrom(body));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchSummary = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const query = buggyId ? `?buggyId=${encodeURIComponent(buggyId)}` : "";
        const body = await api(`/dashboard/summary${query}`);
        setSummary(unwrap(body));
        setError("");
        setLastUpdated(new Date());
      } catch (e) {
        setError(e.message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [buggyId]
  );

  useEffect(() => {
    fetchSummary(false);
    const timer = setInterval(() => {
      fetchSummary(true);
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [fetchSummary]);

  const perStatus = summary?.perStatus || summary?.byStatus || summary?.statusCounts || {};
  const counts = {
    DIAJUKAN: Number(perStatus.DIAJUKAN ?? 0),
    DISETUJUI: Number(perStatus.DISETUJUI ?? 0),
    DITOLAK: Number(perStatus.DITOLAK ?? 0),
    SELESAI: Number(perStatus.SELESAI ?? 0),
  };
  const totalPemesanan = Number(
    summary?.totalPemesanan ??
      summary?.total ??
      counts.DIAJUKAN + counts.DISETUJUI + counts.DITOLAK + counts.SELESAI
  );
  const buggies = Array.isArray(summary?.buggies)
    ? summary.buggies
    : Array.isArray(summary?.armada)
    ? summary.armada
    : [];
  const recentLogs = Array.isArray(summary?.recentLogs)
    ? summary.recentLogs
    : Array.isArray(summary?.logs)
    ? summary.logs
    : [];

  const cards = [
    { label: "Total Pemesanan", value: totalPemesanan, tone: "border-slate-200 bg-white text-slate-900" },
    { label: "Diajukan", value: counts.DIAJUKAN, tone: "border-amber-200 bg-amber-50 text-amber-900" },
    { label: "Disetujui", value: counts.DISETUJUI, tone: "border-emerald-200 bg-emerald-50 text-emerald-900" },
    { label: "Ditolak", value: counts.DITOLAK, tone: "border-red-200 bg-red-50 text-red-900" },
    { label: "Selesai", value: counts.SELESAI, tone: "border-sky-200 bg-sky-50 text-sky-900" },
  ];

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-sky-700">Pemantauan Real-Time</p>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Monitoring</h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan seluruh pemesanan dan ketersediaan slot kursi buggy (otomatis diperbarui tiap 5 detik).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter unit buggy"
            value={buggyId}
            onChange={(e) => setBuggyId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
          >
            <option value="">Semua unit buggy</option>
            {buggyOptions.map((b) => (
              <option key={b.id} value={b.id}>
                {b.kodeUnit ? `${b.kodeUnit} — ` : ""}
                {b.namaBuggy || `Buggy #${b.id}`}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fetchSummary(false)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Muat ulang
          </button>
        </div>
      </header>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Auto-refresh aktif (interval 5 detik)</span>
        <span>
          Terakhir diperbarui:{" "}
          {lastUpdated
            ? lastUpdated.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
            : "-"}
        </span>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Gagal memuat ringkasan dashboard: {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Memuat data dashboard...
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {cards.map((card) => (
              <div key={card.label} className={`rounded-xl border p-4 ${card.tone}`}>
                <p className="text-xs font-medium uppercase tracking-wide opacity-80">{card.label}</p>
                <p className="mt-2 text-3xl font-bold tabular-nums">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">Ketersediaan Slot Armada Buggy</h2>
                <Link to="/buggy" className="text-sm font-medium text-sky-700 hover:underline">
                  Kelola armada →
                </Link>
              </div>

              {buggies.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">Belum ada data unit buggy.</p>
              ) : (
                <div className="space-y-4">
                  {buggies.map((b) => {
                    const maks = Number(b.kapasitasMaks || 0);
                    const sisa = Number(b.slotTersedia ?? 0);
                    const terisi = Math.max(0, maks - sisa);
                    const pct = maks > 0 ? Math.min(100, Math.round((terisi / maks) * 100)) : 0;
                    return (
                      <div key={b.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono text-xs font-semibold text-sky-800">{b.kodeUnit}</span>
                            <span className="ml-2 font-semibold text-slate-900">{b.namaBuggy}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span
                              className={`rounded-full px-2 py-0.5 font-medium ${
                                b.statusAktif === false
                                  ? "bg-slate-200 text-slate-600"
                                  : sisa === 0
                                  ? "bg-red-100 text-red-700"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}
                            >
                              {b.statusAktif === false ? "Nonaktif" : sisa === 0 ? "Penuh" : `${sisa} slot kosong`}
                            </span>
                            <span className="font-mono text-slate-600">
                              Terisi {terisi}/{maks}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full transition-all ${
                              sisa === 0 ? "bg-red-600" : pct >= 70 ? "bg-amber-500" : "bg-sky-600"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">Aktivitas Terbaru</h2>
                <Link to="/pemesanan" className="text-sm font-medium text-sky-700 hover:underline">
                  Lihat semua
                </Link>
              </div>

              {recentLogs.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">Belum ada log transaksi.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {recentLogs.map((log) => (
                    <li key={log.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/pemesanan/${log.pemesananId}`}
                          className="font-semibold text-sky-700 hover:underline"
                        >
                          Pesanan #{log.pemesananId}
                        </Link>
                        <StatusBadge status={log.aksi} />
                      </div>
                      {log.pemesanan?.namaPemesan && (
                        <p className="mt-0.5 text-xs text-slate-700">{log.pemesanan.namaPemesan}</p>
                      )}
                      <p className="mt-0.5 text-xs text-slate-500">
                        {log.keterangan || "Perubahan status"} · Slot:{" "}
                        {log.perubahanSlot > 0 ? `+${log.perubahanSlot}` : log.perubahanSlot ?? 0} (sisa{" "}
                        {log.sisaSlotAkhir ?? "-"})
                      </p>
                      <time className="mt-1 block text-[11px] text-slate-400">
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleString("id-ID", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })
                          : "-"}
                      </time>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}

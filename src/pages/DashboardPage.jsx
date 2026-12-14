import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, unwrap } from "../lib/api";
import StatusBadge from "../components/StatusBadge";

const REFRESH_MS = 5000;

const DUMMY_TRACKING_BUGGIES = [
  {
    id: 1,
    kodeUnit: "B-01",
    namaBuggy: "Buggy Merah",
    statusAktif: true,
    stops: ["Gerbang Utama ITS", "Rektorat", "Perpustakaan Pusat", "Dep. TI", "Teknik Elektro"],
  },
  {
    id: 2,
    kodeUnit: "B-02",
    namaBuggy: "Buggy Biru",
    statusAktif: true,
    stops: ["Dep. TI", "Perpustakaan Pusat", "Student Center", "Masjid Manarul Ilmi", "Asrama"],
  },
  {
    id: 3,
    kodeUnit: "B-03",
    namaBuggy: "Buggy Hijau",
    statusAktif: true,
    stops: ["Gerbang Utama ITS", "Rektorat", "Masjid Manarul Ilmi", "Student Center", "Asrama"],
  },
  {
    id: 4,
    kodeUnit: "B-04",
    namaBuggy: "Buggy Kuning",
    statusAktif: true,
    stops: ["Dep. TI", "Teknik Elektro", "Perpustakaan Pusat"],
  },
];

function listFrom(body) {
  const value = unwrap(body);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
}

function formatEta(seconds) {
  if (seconds <= 10) return "Tiba sebentar lagi";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `~${secs} detik lagi`;
  return `~${mins} mnt ${secs} dtk lagi`;
}

export default function DashboardPage() {
  const [buggyOptions, setBuggyOptions] = useState([]);
  const [buggyId, setBuggyId] = useState("");
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // State simulasi posisi halte & ETA (detik) tiap unit buggy (dummy tanpa ubah skema DB)
  const [trackingState, setTrackingState] = useState({});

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

  // Gunakan ruteHalte asli dari database jika tersedia; fallback ke rute dummy jika DB belum tersambung
  const trackedUnits = useMemo(() => {
    if (buggies.length > 0) {
      return buggies.map((b, idx) => {
        const dbStops = (b.ruteHalte || [])
          .map((r) => r.halte?.namaHalte || r.halte?.kodeHalte)
          .filter(Boolean);
        const fallbackStops = DUMMY_TRACKING_BUGGIES[idx % DUMMY_TRACKING_BUGGIES.length].stops;
        return {
          id: b.id,
          kodeUnit: b.kodeUnit,
          namaBuggy: b.namaBuggy,
          statusAktif: b.statusAktif !== false,
          stops: dbStops.length >= 2 ? dbStops : fallbackStops,
        };
      });
    }
    return DUMMY_TRACKING_BUGGIES;
  }, [buggies]);

  // Inisialisasi posisi awal & hitung mundur ETA tiap 1 detik
  useEffect(() => {
    setTrackingState((prev) => {
      const next = { ...prev };
      trackedUnits.forEach((u, idx) => {
        if (!next[u.id]) {
          next[u.id] = {
            stopIdx: idx % u.stops.length,
            etaSec: 75 + idx * 35,
          };
        }
      });
      return next;
    });

    const ticker = setInterval(() => {
      setTrackingState((prev) => {
        const next = { ...prev };
        trackedUnits.forEach((u) => {
          if (!u.statusAktif || u.stops.length < 2) return;
          const cur = next[u.id] || { stopIdx: 0, etaSec: 90 };
          if (cur.etaSec <= 1) {
            next[u.id] = {
              stopIdx: (cur.stopIdx + 1) % u.stops.length,
              etaSec: 120,
            };
          } else {
            next[u.id] = { ...cur, etaSec: cur.etaSec - 1 };
          }
        });
        return next;
      });
    }, 1000);

    return () => clearInterval(ticker);
  }, [trackedUnits]);

  const advanceStop = (unitId, totalStops) => {
    setTrackingState((prev) => {
      const cur = prev[unitId] || { stopIdx: 0, etaSec: 120 };
      return {
        ...prev,
        [unitId]: {
          stopIdx: (cur.stopIdx + 1) % totalStops,
          etaSec: 120,
        },
      };
    });
  };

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
            Ringkasan seluruh pemesanan, simulasi posisi buggy, dan ketersediaan slot kursi (otomatis diperbarui tiap 5 detik).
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

          {/* Panel Simulasi Live Tracking Posisi Buggy & ETA */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Live Tracking Posisi Buggy &amp; Estimasi Tiba
                </h2>
                <p className="text-xs text-slate-500">
                  Simulasi pergerakan halte-ke-halte beserta estimasi waktu tiba di halte berikutnya.
                </p>
              </div>
              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                Mode Simulasi Aktif
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {trackedUnits.map((unit) => {
                const st = trackingState[unit.id] || { stopIdx: 0, etaSec: 120 };
                const currentStop = unit.stops[st.stopIdx % unit.stops.length];
                const nextStop = unit.stops[(st.stopIdx + 1) % unit.stops.length];
                return (
                  <div
                    key={unit.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-sky-800">{unit.kodeUnit}</span>
                        <span className="ml-2 font-semibold text-slate-900">{unit.namaBuggy}</span>
                      </div>
                      <button
                        type="button"
                        disabled={!unit.statusAktif}
                        onClick={() => advanceStop(unit.id, unit.stops.length)}
                        className="rounded-md border border-sky-200 bg-white px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-40"
                      >
                        Lanjut halte →
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs border border-slate-200">
                      <div>
                        <span className="text-slate-500">Posisi saat ini: </span>
                        <strong className="text-slate-900">{currentStop}</strong>
                      </div>
                      <div className="font-medium text-emerald-700">
                        Menuju {nextStop} ·{" "}
                        <span className="font-mono font-semibold">{formatEta(st.etaSec)}</span>
                      </div>
                    </div>

                    {/* Visual Jalur Halte */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {unit.stops.map((stopName, i) => {
                        const isCurrent = i === st.stopIdx % unit.stops.length;
                        const isNext = i === (st.stopIdx + 1) % unit.stops.length;
                        return (
                          <div key={`${unit.id}-${stopName}-${i}`} className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs ${
                                isCurrent
                                  ? "bg-sky-700 font-semibold text-white shadow-sm"
                                  : isNext
                                  ? "border border-emerald-400 bg-emerald-50 font-medium text-emerald-800"
                                  : "bg-slate-200/70 text-slate-600"
                              }`}
                            >
                              {isCurrent && <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />}
                              {stopName}
                            </span>
                            {i < unit.stops.length - 1 && (
                              <span className="text-xs text-slate-400">→</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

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

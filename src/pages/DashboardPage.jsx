import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, unwrap } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../lib/auth";

const REFRESH_MS = 5000;

const DUMMY_TRACKING_BUGGIES = [
  {
    id: 1,
    kodeUnit: "B-01",
    namaBuggy: "Buggy Merah",
    statusAktif: true,
    stops: ["Masjid Manarul Ilmi", "FTEIC (Sistem Informasi - Teknik Informatika)", "FTI", "Asrama Mahasiswa"],
  },
  {
    id: 2,
    kodeUnit: "B-02",
    namaBuggy: "Buggy Biru",
    statusAktif: true,
    stops: ["Robotika", "FTSPK (Teknik Geomatika - PWK)", "PENS", "PPNS"],
  },
  {
    id: 3,
    kodeUnit: "B-03",
    namaBuggy: "Buggy Hijau",
    statusAktif: true,
    stops: ["FTSPK (Teknik Geomatika - PWK)", "Rektorat", "FSAD", "GOR Pertamina"],
  },
  {
    id: 4,
    kodeUnit: "B-04",
    namaBuggy: "Buggy Kuning",
    statusAktif: true,
    stops: ["FTI", "RS ITS", "FTK", "FTEIC (Sistem Informasi - Teknik Informatika)", "FDKBD"],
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
  const { user, isSopir } = useAuth();
  const lockedBuggyId = isSopir && user?.buggyId ? String(user.buggyId) : "";
  const [buggyOptions, setBuggyOptions] = useState([]);
  const [buggyId, setBuggyId] = useState(lockedBuggyId);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [slotError, setSlotError] = useState("");
  const [slotUpdatingId, setSlotUpdatingId] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [trackingState, setTrackingState] = useState({});

  useEffect(() => {
    setBuggyId(lockedBuggyId);
  }, [lockedBuggyId]);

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
        const params = new URLSearchParams();
        const activeBuggyId = lockedBuggyId || buggyId;
        if (activeBuggyId) params.set("buggyId", activeBuggyId);
        if (!isSopir && user?.nrp) params.set("nrp", user.nrp);
        const query = params.toString() ? `?${params.toString()}` : "";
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
    [buggyId, lockedBuggyId, isSopir, user?.nrp]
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

  const updateBuggySlot = async (targetBuggyId, delta) => {
    if (slotUpdatingId) return;
    setSlotUpdatingId(targetBuggyId);
    setSlotError("");
    try {
      await api(`/buggy/${targetBuggyId}/slot`, {
        method: "PATCH",
        body: JSON.stringify({ delta }),
      });
      await fetchSummary(true);
    } catch (e) {
      setSlotError(e.message);
    } finally {
      setSlotUpdatingId(null);
    }
  };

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
    {
      label: "Total Pemesanan",
      value: totalPemesanan,
      tone: "border-[#E2E8F0] border-t-4 border-t-[#C8102E] bg-white text-[#0F172A]",
    },
    {
      label: "Diajukan",
      value: counts.DIAJUKAN,
      tone: "border-amber-200 bg-amber-50 text-[#B45309]",
    },
    {
      label: "Disetujui",
      value: counts.DISETUJUI,
      tone: "border-emerald-200 bg-emerald-50 text-[#15803D]",
    },
    {
      label: "Ditolak",
      value: counts.DITOLAK,
      tone: "border-red-200 bg-[#FDF2F4] text-[#C8102E]",
    },
    {
      label: "Selesai",
      value: counts.SELESAI,
      tone: "border-[#E2E8F0] bg-white text-[#475569]",
    },
  ];

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C8102E]">
            Pemantauan Real-Time
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            DASHBOARD MONITORING
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Ringkasan pemesanan, simulasi posisi buggy, dan ketersediaan slot kursi (auto-refresh 5 detik).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!lockedBuggyId && (
            <select
              aria-label="Filter unit buggy"
              value={buggyId}
              onChange={(e) => setBuggyId(e.target.value)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#C8102E] focus:ring-2 focus:ring-red-100"
            >
              <option value="">Semua unit buggy</option>
              {buggyOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.kodeUnit ? `${b.kodeUnit} — ` : ""}
                  {b.namaBuggy || `Buggy #${b.id}`}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => fetchSummary(false)}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#C8102E] hover:text-[#C8102E] transition-colors"
          >
            ↻ Muat ulang
          </button>

          {!isSopir && (
            <Link
              to="/pemesanan/tambah"
              className="rounded-lg bg-[#C8102E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#9E0B22] transition-colors"
            >
              + Pesan Buggy
            </Link>
          )}
        </div>
      </header>

      <div className="flex items-center justify-between text-xs text-[#475569]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
          <span className="inline-block h-2 w-2 rounded-full bg-[#15803D]" />
          Auto-refresh aktif (interval 5 detik)
        </span>
        <span>
          Terakhir diperbarui:{" "}
          <strong className="text-[#0F172A]">
            {lastUpdated
              ? lastUpdated.toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })
              : "-"}
          </strong>
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-[#FDF2F4] p-4 text-sm text-[#9E0B22]"
        >
          Gagal memuat ringkasan dashboard: {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center space-y-2 shadow-sm">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-[#FDF2F4] border-t-[#C8102E]" />
          <p className="text-sm text-[#475569]">Memuat data dashboard...</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {cards.map((card) => (
              <div key={card.label} className={`rounded-xl border p-4 shadow-sm ${card.tone}`}>
                <p className="text-xs font-semibold uppercase tracking-wide opacity-85">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums">{card.value}</p>
              </div>
            ))}
          </div>

          {/* Panel Simulasi Live Tracking Posisi Buggy & ETA */}
          <section className="rounded-xl border border-[#E2E8F0] border-t-4 border-t-[#C8102E] bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Live Tracking Posisi Buggy &amp; Estimasi Tiba
                </h2>
                <p className="text-xs text-[#475569]">
                  Simulasi pergerakan halte-ke-halte beserta estimasi waktu tiba di halte berikutnya.
                </p>
              </div>
              <span className="rounded-full border border-red-200 bg-[#FDF2F4] px-3 py-1 text-xs font-semibold text-[#C8102E]">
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
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#C8102E] px-2 py-0.5 font-mono text-xs font-bold text-white">
                          {unit.kodeUnit}
                        </span>
                        <span className="font-bold text-[#0F172A]">{unit.namaBuggy}</span>
                      </div>
                      {isSopir && (
                        <button
                          type="button"
                          disabled={!unit.statusAktif}
                          onClick={() => advanceStop(unit.id, unit.stops.length)}
                          className="rounded-lg border border-[#C8102E] bg-white px-2.5 py-1 text-xs font-semibold text-[#C8102E] hover:bg-[#FDF2F4] disabled:opacity-40 transition-colors"
                        >
                          Lanjut halte →
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs">
                      <div>
                        <span className="text-[#475569]">Posisi saat ini: </span>
                        <strong className="text-[#0F172A]">{currentStop}</strong>
                      </div>
                      <div className="font-semibold text-[#15803D]">
                        Menuju {nextStop} ·{" "}
                        <span className="font-mono font-bold">{formatEta(st.etaSec)}</span>
                      </div>
                    </div>

                    {/* Visual Jalur Halte: Posisi bus disorot Merah (#C8102E) */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {unit.stops.map((stopName, i) => {
                        const isCurrent = i === st.stopIdx % unit.stops.length;
                        const isNext = i === (st.stopIdx + 1) % unit.stops.length;
                        return (
                          <div
                            key={`${unit.id}-${stopName}-${i}`}
                            className="flex items-center gap-1.5"
                          >
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs ${
                                isCurrent
                                  ? "bg-[#C8102E] font-semibold text-white shadow-sm"
                                  : isNext
                                  ? "border border-emerald-300 bg-emerald-50 font-medium text-[#15803D]"
                                  : "bg-slate-200/70 text-[#475569]"
                              }`}
                            >
                              {isCurrent && (
                                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                              )}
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
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Ketersediaan Slot Armada Buggy
                </h2>
                {isSopir && (
                  <Link
                    to="/buggy"
                    className="text-xs font-semibold text-[#C8102E] hover:underline"
                  >
                    Kelola armada →
                  </Link>
                )}
              </div>

              {slotError && (
                <div
                  role="alert"
                  className="mb-3 rounded-lg border border-red-200 bg-[#FDF2F4] px-3 py-2 text-xs text-[#9E0B22]"
                >
                  {slotError}
                </div>
              )}

              {buggies.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#475569]">
                  Belum ada data unit buggy.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {buggies.map((b) => {
                    const maks = Number(b.kapasitasMaks || 0);
                    const sisa = Number(b.slotTersedia ?? 0);
                    const terisi = Math.max(0, maks - sisa);
                    const pct = maks > 0 ? Math.min(100, Math.round((terisi / maks) * 100)) : 0;
                    const isFull = b.statusAktif !== false && sisa === 0;
                    return (
                      <div
                        key={b.id}
                        className={`rounded-xl border p-3.5 ${
                          isFull
                            ? "border-[#C8102E] bg-[#FDF2F4]"
                            : "border-[#E2E8F0] bg-[#F8FAFC]"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#C8102E] px-2 py-0.5 font-mono text-xs font-bold text-white">
                              {b.kodeUnit}
                            </span>
                            <span className="font-bold text-[#0F172A]">{b.namaBuggy}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                b.statusAktif === false
                                  ? "bg-slate-200 text-[#475569]"
                                  : sisa === 0
                                  ? "bg-[#C8102E] text-white"
                                  : "bg-emerald-50 border border-emerald-200 text-[#15803D]"
                              }`}
                            >
                              {b.statusAktif === false
                                ? "Nonaktif"
                                : sisa === 0
                                ? "Penuh"
                                : `${sisa} slot kosong`}
                            </span>
                            <span className="font-mono text-[#475569]">
                              Terisi {terisi}/{maks}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full transition-all ${
                              sisa === 0
                                ? "bg-[#C8102E]"
                                : pct >= 70
                                ? "bg-[#B45309]"
                                : "bg-[#15803D]"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {isSopir && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5 text-xs">
                            <span className="text-[#475569]">
                              Atur penumpang di buggy ({terisi} terisi, sisa {sisa}):
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={slotUpdatingId === b.id || terisi <= 0}
                                onClick={() => updateBuggySlot(b.id, 1)}
                                className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                              >
                                −1 Turun (Slot +1)
                              </button>
                              <button
                                type="button"
                                disabled={slotUpdatingId === b.id || sisa <= 0}
                                onClick={() => updateBuggySlot(b.id, -1)}
                                className="rounded-lg border border-red-200 bg-[#FDF2F4] px-2.5 py-1 font-semibold text-[#C8102E] hover:bg-red-100 disabled:opacity-40"
                              >
                                +1 Naik (Slot −1)
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#0F172A]">Aktivitas Terbaru</h2>
                <Link
                  to="/pemesanan"
                  className="text-xs font-semibold text-[#C8102E] hover:underline"
                >
                  Lihat semua
                </Link>
              </div>

              {recentLogs.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#475569]">
                  Belum ada log transaksi.
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] text-sm">
                  {recentLogs.map((log) => (
                    <li key={log.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/pemesanan/${log.pemesananId}`}
                          className="font-bold text-[#C8102E] hover:underline"
                        >
                          Pesanan #{log.pemesananId}
                        </Link>
                        <StatusBadge status={log.aksi} />
                      </div>
                      {log.pemesanan?.namaPemesan && (
                        <p className="mt-0.5 text-xs font-medium text-[#0F172A]">
                          {log.pemesanan.namaPemesan}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {log.keterangan || "Perubahan status"} · Slot:{" "}
                        {log.perubahanSlot > 0
                          ? `+${log.perubahanSlot}`
                          : log.perubahanSlot ?? 0}{" "}
                        (sisa {log.sisaSlotAkhir ?? "-"})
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

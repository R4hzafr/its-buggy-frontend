import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, unwrap } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import ItsCampusMap from "../components/ItsCampusMap";
import { useAuth } from "../lib/auth";

const REFRESH_MS = 5000;

function listFrom(body) {
  const value = unwrap(body);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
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

  const activeFilterBuggyId = lockedBuggyId || buggyId;

  const cards = [
    {
      label: "Total Pemesanan",
      value: totalPemesanan,
      tone: "border-[#E2E8F0] border-t-4 border-t-[#C8102E] bg-white text-[#0F172A]",
    },
    {
      label: "Diajukan",
      value: counts.DIAJUKAN,
      tone: "border-amber-200 border-t-4 border-t-amber-500 bg-white text-[#B45309]",
    },
    {
      label: "Disetujui",
      value: counts.DISETUJUI,
      tone: "border-emerald-200 border-t-4 border-t-emerald-600 bg-white text-[#15803D]",
    },
    {
      label: "Ditolak",
      value: counts.DITOLAK,
      tone: "border-red-200 border-t-4 border-t-[#C8102E] bg-white text-[#C8102E]",
    },
    {
      label: "Selesai",
      value: counts.SELESAI,
      tone: "border-slate-200 border-t-4 border-t-slate-500 bg-white text-[#334155]",
    },
  ];

  return (
    <section className="space-y-6">
      {/* Top Hero Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#C8102E]">
            {isSopir
              ? `Panel Operasional • ${user?.label || "Sopir"}`
              : `Portal Penumpang • Mahasiswa NRP ${user?.nrp || "-"}`}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Dashboard &amp; Pelacakan Armada ITS
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Pantau posisi bus buggy di peta kampus Sukolilo, sisa kursi aktif, dan ringkasan status perjalanan secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!lockedBuggyId && (
            <select
              aria-label="Filter unit buggy"
              value={buggyId}
              onChange={(e) => setBuggyId(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:border-[#C8102E] focus:bg-white focus:ring-2 focus:ring-red-100"
            >
              <option value="">Semua armada buggy</option>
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
            className="rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#C8102E] hover:text-[#C8102E] transition-colors cursor-pointer"
          >
            ↻ Segarkan
          </button>

          {!isSopir && (
            <Link
              to="/pemesanan/tambah"
              className="rounded-xl bg-gradient-to-r from-[#C8102E] to-[#A60D26] px-4 py-2 text-sm font-bold text-white shadow-sm hover:from-[#B00E28] hover:to-[#8F0B20] transition-all"
            >
              + Pesan Shuttle
            </Link>
          )}
        </div>
      </header>

      <div className="flex items-center justify-between px-1 text-xs text-[#64748B]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803D]">
          <span className="inline-block h-2 w-2 rounded-full bg-[#15803D] animate-pulse" />
          Sinkronisasi otomatis aktif (Dashboard 5 dtk • Peta GPS 2 dtk)
        </span>
        <span>
          Pembaruan terakhir:{" "}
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

      {/* Summary Status Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className={`rounded-2xl border p-4 shadow-sm ${card.tone}`}>
            <p className="text-xs font-bold uppercase tracking-wider opacity-80">{card.label}</p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums">
              {loading ? "…" : card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Interactive ITS Campus Map Live Bus Tracker */}
      <ItsCampusMap filterBuggyId={activeFilterBuggyId} isSopir={isSopir} />

      {/* Fleet Slot Occupancy & Recent Transaction Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#0F172A]">
                Kapasitas &amp; Sisa Kursi Armada
              </h2>
              <p className="text-xs text-[#64748B]">
                Kuota kursi kosong saat ini pada masing-masing unit buggy.
              </p>
            </div>
            {isSopir && (
              <Link
                to="/buggy"
                className="text-xs font-bold text-[#C8102E] hover:underline"
              >
                Kelola armada →
              </Link>
            )}
          </div>

          {slotError && (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-red-200 bg-[#FDF2F4] px-3.5 py-2.5 text-xs text-[#9E0B22]"
            >
              {slotError}
            </div>
          )}

          {loading ? (
            <p className="py-8 text-center text-sm text-[#64748B]">Memuat status kursi armada...</p>
          ) : buggies.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#64748B]">Belum ada data unit buggy.</p>
          ) : (
            <div className="space-y-3.5">
              {buggies.map((b) => {
                const maks = Number(b.kapasitasMaks || 0);
                const sisa = Number(b.slotTersedia ?? 0);
                const terisi = Math.max(0, maks - sisa);
                const pct = maks > 0 ? Math.min(100, Math.round((terisi / maks) * 100)) : 0;
                const isFull = b.statusAktif !== false && sisa === 0;
                const stops = (b.ruteHalte || [])
                  .map((r) => r.halte?.kodeHalte || r.halte?.namaHalte)
                  .filter(Boolean);

                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-4 transition ${
                      isFull
                        ? "border-red-200 bg-[#FDF2F4]"
                        : "border-[#E2E8F0] bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-lg bg-[#C8102E] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                          {b.kodeUnit}
                        </span>
                        <span className="font-bold text-[#0F172A]">{b.namaBuggy}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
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
                            : `${sisa} kursi kosong`}
                        </span>
                        <span className="font-mono font-semibold text-[#475569]">
                          Terisi {terisi}/{maks}
                        </span>
                      </div>
                    </div>

                    {stops.length > 0 && (
                      <p className="mt-1.5 text-xs text-[#64748B]">
                        Rute: <span className="font-medium text-[#334155]">{stops.join(" → ")}</span>
                      </p>
                    )}

                    <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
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
                          Kontrol cepat penumpang ({terisi} di dalam buggy, sisa {sisa}):
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={slotUpdatingId === b.id || terisi <= 0}
                            onClick={() => updateBuggySlot(b.id, 1)}
                            className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40 cursor-pointer"
                          >
                            −1 Turun (Slot +1)
                          </button>
                          <button
                            type="button"
                            disabled={slotUpdatingId === b.id || sisa <= 0}
                            onClick={() => updateBuggySlot(b.id, -1)}
                            className="rounded-lg border border-red-200 bg-[#FDF2F4] px-2.5 py-1 font-semibold text-[#C8102E] hover:bg-red-100 disabled:opacity-40 cursor-pointer"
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

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#0F172A]">Log Transaksi Terbaru</h2>
            <Link to="/pemesanan" className="text-xs font-bold text-[#C8102E] hover:underline">
              Semua pesanan →
            </Link>
          </div>

          {recentLogs.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[#334155]">Belum ada aktivitas</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Riwayat pengajuan, persetujuan, dan pengembalian slot akan tercatat di sini.
              </p>
            </div>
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
                    <p className="mt-0.5 text-xs font-medium text-[#334155]">
                      {log.pemesanan.namaPemesan}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {log.keterangan || "Perubahan status"} • Slot:{" "}
                    {log.perubahanSlot > 0 ? `+${log.perubahanSlot}` : log.perubahanSlot ?? 0} (sisa{" "}
                    {log.sisaSlotAkhir ?? "-"})
                  </p>
                  <time className="mt-1 block text-[11px] text-[#94A3B8]">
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
    </section>
  );
}

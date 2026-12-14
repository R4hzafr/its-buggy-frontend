import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, unwrap } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import LogTimeline from "../components/LogTimeline";
import { useAuth } from "../lib/auth";

export default function DetailPemesananPage() {
  const { id } = useParams();
  const { isSopir } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDetail = useCallback(async () => {
    try {
      const body = await api(`/pemesanan/${id}`);
      setData(unwrap(body));
      setLoadError("");
    } catch (e) {
      setLoadError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    fetchDetail();
  }, [fetchDetail]);

  const doAction = async (aksi) => {
    if (actionLoading) return; // blokir klik ganda
    setActionLoading(true);
    setActionError("");
    try {
      await api(`/pemesanan/${id}/${aksi}`, { method: "PATCH" });
    } catch (e) {
      // transaksi di-rollback backend (mis. slot tidak cukup)
      setActionError(e.message);
    } finally {
      await fetchDetail(); // sinkronkan ulang status & log dari server
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center space-y-2">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-[#FDF2F4] border-t-[#C8102E]" />
        <p className="text-sm text-[#475569]">Memuat detail pemesanan...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl space-y-3">
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-[#FDF2F4] p-4 text-sm text-[#9E0B22]"
        >
          {loadError}
        </div>
        <Link
          to="/pemesanan"
          className="inline-block text-sm font-semibold text-[#C8102E] hover:underline"
        >
          ← Kembali ke daftar pemesanan
        </Link>
      </div>
    );
  }

  const penumpang = data.detailPenumpang || data.penumpang || [];
  const logs = data.logTransaksi || data.logs || [];
  const btn =
    "rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/pemesanan"
        className="inline-block text-xs font-semibold text-[#C8102E] hover:text-[#9E0B22] hover:underline"
      >
        ← Kembali ke Daftar Pemesanan
      </Link>

      <section className="rounded-xl border border-[#E2E8F0] border-t-4 border-t-[#C8102E] bg-white p-5 sm:p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C8102E]">
              Detail Reservasi
            </p>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">
              Pemesanan #{data.id}
            </h1>
          </div>
          <StatusBadge status={data.status} />
        </div>

        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-[#475569]">Unit Buggy</dt>
            <dd className="mt-1">
              <span className="inline-block rounded bg-[#C8102E] px-2.5 py-0.5 text-xs font-bold uppercase text-white">
                {data.buggy?.namaBuggy || data.buggy?.kodeBuggy || data.buggy?.kodeUnit || "-"}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#475569]">Jumlah Kursi</dt>
            <dd className="mt-1 font-bold text-[#0F172A]">{data.jumlahKursi} kursi</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#475569]">Halte Asal</dt>
            <dd className="mt-1 font-semibold text-[#0F172A]">
              {(data.halteAsal || data.halteNaik)?.namaHalte || "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#475569]">Halte Tujuan</dt>
            <dd className="mt-1 font-semibold text-[#0F172A]">
              {(data.halteTujuan || data.halteTurun)?.namaHalte || "-"}
            </dd>
          </div>
          {data.buggy?.slotTersedia != null && (
            <div>
              <dt className="text-xs font-medium text-[#475569]">Slot Tersedia Saat Ini</dt>
              <dd className="mt-1 font-semibold text-[#0F172A]">
                {data.buggy.slotTersedia} / {data.buggy.kapasitasMaks ?? "-"} kursi
              </dd>
            </div>
          )}
          {data.namaPemesan && (
            <div>
              <dt className="text-xs font-medium text-[#475569]">Nama Pemesan</dt>
              <dd className="mt-1 font-semibold text-[#0F172A]">{data.namaPemesan}</dd>
            </div>
          )}
        </dl>

        {actionError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-[#FDF2F4] p-3.5 text-sm text-[#9E0B22]"
          >
            <strong>Aksi dibatalkan (rollback):</strong> {actionError}
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
          {isSopir ? (
            <>
              {data.status === "DIAJUKAN" && (
                <>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => doAction("setujui")}
                    className={`${btn} bg-[#15803D] hover:bg-emerald-800`}
                  >
                    {actionLoading ? "Memproses..." : "Setujui"}
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => doAction("tolak")}
                    className={`${btn} bg-[#C8102E] hover:bg-[#9E0B22]`}
                  >
                    Tolak
                  </button>
                </>
              )}
              {data.status === "DISETUJUI" && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => doAction("selesai")}
                  className={`${btn} bg-[#C8102E] hover:bg-[#9E0B22]`}
                >
                  {actionLoading ? "Memproses..." : "Selesai (Turun)"}
                </button>
              )}
              {(data.status === "DITOLAK" || data.status === "SELESAI") && (
                <p className="text-sm text-[#475569]">
                  Pemesanan sudah final, tidak ada aksi tersedia.
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-[#475569]">
              {data.status === "DIAJUKAN" &&
                "Pesanan Anda sedang menunggu konfirmasi dari Sopir / Operator Buggy."}
              {data.status === "DISETUJUI" &&
                "Pesanan disetujui! Silakan bersiap naik di halte asal."}
              {data.status === "DITOLAK" &&
                "Pesanan ditolak (slot penuh / tidak tersedia). Silakan ajukan pada unit buggy lain."}
              {data.status === "SELESAI" &&
                "Perjalanan selesai. Terima kasih telah menggunakan Buggy Car ITS."}
            </p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-[#0F172A]">
          Daftar Anggota ({penumpang.length})
        </h2>
        {penumpang.length === 0 ? (
          <p className="text-sm text-[#475569]">Tidak ada data penumpang.</p>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs uppercase tracking-wider text-[#475569]">
              <tr>
                <th className="px-3 py-2.5 font-semibold">#</th>
                <th className="px-3 py-2.5 font-semibold">Nama</th>
                <th className="px-3 py-2.5 font-semibold">NRP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {penumpang.map((p, i) => (
                <tr key={p.id ?? i}>
                  <td className="px-3 py-2.5 text-[#475569]">{i + 1}</td>
                  <td className="px-3 py-2.5 font-medium text-[#0F172A]">
                    {p.namaPenumpang || p.nama}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[#475569]">{p.nrp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-[#0F172A]">Riwayat Transaksi</h2>
        <LogTimeline logs={logs} />
      </section>
    </div>
  );
}

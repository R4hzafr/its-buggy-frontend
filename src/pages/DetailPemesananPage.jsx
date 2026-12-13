import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, unwrap } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import LogTimeline from "../components/LogTimeline";

export default function DetailPemesananPage() {
  const { id } = useParams();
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

  if (loading) return <p className="p-6 text-center text-slate-500">Memuat detail...</p>;
  if (loadError)
    return (
      <main className="mx-auto max-w-3xl p-4">
        <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {loadError}
        </div>
        <Link to="/pemesanan" className="mt-3 inline-block text-sky-700 underline">
          ← Kembali ke daftar
        </Link>
      </main>
    );

  const penumpang = data.detailPenumpang || [];
  const logs = data.logTransaksi || data.logs || [];
  const btn =
    "rounded-md px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4">
      <Link to="/pemesanan" className="text-sm text-sky-700 hover:underline">
        ← Kembali ke daftar
      </Link>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-slate-800">Pemesanan #{data.id}</h1>
          <StatusBadge status={data.status} />
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Unit Buggy</dt>
            <dd className="font-medium">
              {data.buggy?.namaBuggy || data.buggy?.kodeBuggy || "-"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Jumlah kursi</dt>
            <dd className="font-medium">{data.jumlahKursi}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Halte asal</dt>
            <dd className="font-medium">
              {(data.halteAsal || data.halteNaik)?.namaHalte || "-"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Halte tujuan</dt>
            <dd className="font-medium">
              {(data.halteTujuan || data.halteTurun)?.namaHalte || "-"}
            </dd>
          </div>
          {data.buggy?.slotTersedia != null && (
            <div>
              <dt className="text-slate-500">Slot tersedia saat ini</dt>
              <dd className="font-medium">
                {data.buggy.slotTersedia} / {data.buggy.kapasitasMaks ?? "-"}
              </dd>
            </div>
          )}
        </dl>

        {actionError && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700"
          >
            <strong>Aksi dibatalkan (rollback):</strong> {actionError}
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {data.status === "DIAJUKAN" && (
            <>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => doAction("setujui")}
                className={`${btn} bg-emerald-600 hover:bg-emerald-700`}
              >
                {actionLoading ? "Memproses..." : "Setujui"}
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => doAction("tolak")}
                className={`${btn} bg-red-600 hover:bg-red-700`}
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
              className={`${btn} bg-sky-700 hover:bg-sky-800`}
            >
              {actionLoading ? "Memproses..." : "Selesai (turun)"}
            </button>
          )}
          {(data.status === "DITOLAK" || data.status === "SELESAI") && (
            <p className="text-sm text-slate-500">
              Pemesanan sudah final, tidak ada aksi tersedia.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">
          Daftar Anggota ({penumpang.length})
        </h2>
        {penumpang.length === 0 ? (
          <p className="text-sm text-slate-500">Tidak ada data penumpang.</p>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="py-2 pr-4">#</th>
                <th className="py-2 pr-4">Nama</th>
                <th className="py-2">NRP</th>
              </tr>
            </thead>
            <tbody>
              {penumpang.map((p, i) => (
                <tr key={p.id ?? i} className="border-t border-slate-100">
                  <td className="py-2 pr-4">{i + 1}</td>
                  <td className="py-2 pr-4">{p.namaPenumpang || p.nama || "-"}</td>
                  <td className="py-2 font-mono">{p.nrp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">Riwayat Transaksi</h2>
        <LogTimeline logs={logs} />
      </section>
    </main>
  );
}
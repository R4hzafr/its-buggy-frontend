import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, unwrap } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import PaginationBar from "../components/PaginationBar";
import { useAuth } from "../lib/auth";

const PAGE_SIZE = 10;
const STATUS_TABS = [
  { value: "SEMUA", label: "Semua" },
  { value: "DIAJUKAN", label: "Diajukan" },
  { value: "DISETUJUI", label: "Disetujui" },
  { value: "DITOLAK", label: "Ditolak" },
  { value: "SELESAI", label: "Selesai" },
];

const fieldClass =
  "mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#C8102E] focus:bg-white focus:ring-2 focus:ring-red-100";

export default function DaftarPemesananPage() {
  const { user, isSopir } = useAuth();
  const [rows, setRows] = useState([]);
  const [buggies, setBuggies] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("SEMUA");
  const [buggyId, setBuggyId] = useState(
    isSopir && user?.buggyId ? String(user.buggyId) : ""
  );
  const [sort, setSort] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let active = true;
    api("/options/buggy")
      .then((body) => {
        const result = unwrap(body);
        if (active) setBuggies(Array.isArray(result) ? result : result?.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchPemesanan = useCallback(
    async (signal = { active: true }) => {
      setLoading(true);
      setError("");
      const [sortBy, order] = sort.split(":");
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        sort: sortBy,
        order,
      });
      if (search.trim()) params.set("search", search.trim());
      if (status !== "SEMUA") params.set("status", status);
      const effectiveBuggyId = isSopir && user?.buggyId ? String(user.buggyId) : buggyId;
      if (effectiveBuggyId) params.set("buggyId", effectiveBuggyId);
      if (!isSopir && user?.nrp) params.set("nrp", user.nrp);

      try {
        const body = await api(`/pemesanan?${params}`);
        const result = unwrap(body);
        const list = Array.isArray(result)
          ? result
          : result?.items || result?.data || result?.pemesanan || [];
        if (!signal.active) return;
        setRows(Array.isArray(list) ? list : []);
        const meta = body?.meta || result?.pagination || result?.meta || result;
        const total = Number(meta?.total ?? meta?.totalItems ?? list.length);
        setPagination({
          total,
          totalPages: Number(
            meta?.totalPages ?? meta?.lastPage ?? Math.max(1, Math.ceil(total / PAGE_SIZE))
          ),
        });
      } catch (e) {
        if (signal.active) setError(e.message);
      } finally {
        if (signal.active) setLoading(false);
      }
    },
    [search, status, buggyId, sort, page, isSopir, user?.nrp, user?.buggyId]
  );

  useEffect(() => {
    const signal = { active: true };
    fetchPemesanan(signal);
    return () => {
      signal.active = false;
    };
  }, [fetchPemesanan]);

  const handleDelete = async (item) => {
    if (!window.confirm(`Hapus pemesanan #${item.id}?`)) return;
    setDeletingId(item.id);
    setActionError("");
    try {
      await api(`/pemesanan/${item.id}`, { method: "DELETE" });
      await fetchPemesanan();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setDeletingId(null);
    }
  };

  const changeFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const pageCount = Math.max(1, pagination.totalPages);

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C8102E]">
            ITS Campus Shuttle • My Bookings
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            DAFTAR PEMESANAN BUGGY CAR
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Cari, filter, dan pantau status perjalanan buggy kampus secara real-time.
          </p>
        </div>
        <Link
          to="/pemesanan/tambah"
          className="rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#9E0B22]"
        >
          + Pesan Buggy Car →
        </Link>
      </header>

      {/* Panel Filter dengan Aksen Merah */}
      <div className="space-y-3 rounded-xl border border-[#E2E8F0] border-t-4 border-t-[#C8102E] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] pb-3">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => changeFilter(setStatus)(tab.value)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                status === tab.value
                  ? "bg-[#C8102E] text-white"
                  : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#C8102E] hover:text-[#C8102E]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-[#475569] lg:col-span-2">
            Cari Nama / NRP
            <input
              value={search}
              onChange={(e) => changeFilter(setSearch)(e.target.value)}
              placeholder="Ketik nama pemesan, penumpang, atau NRP..."
              className={fieldClass}
            />
          </label>
          <label className="text-xs font-semibold text-[#475569]">
            Unit Buggy
            <select
              value={buggyId}
              onChange={(e) => changeFilter(setBuggyId)(e.target.value)}
              className={fieldClass}
            >
              <option value="">Semua Buggy</option>
              {buggies.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.namaBuggy || b.kodeBuggy || `Buggy #${b.id}`}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-[#475569]">
            Urutkan
            <select
              value={sort}
              onChange={(e) => changeFilter(setSort)(e.target.value)}
              className={fieldClass}
            >
              <option value="createdAt:desc">Terbaru</option>
              <option value="createdAt:asc">Terlama</option>
              <option value="jumlahKursi:desc">Kursi terbanyak</option>
              <option value="jumlahKursi:asc">Kursi tersedikit</option>
            </select>
          </label>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-[#FDF2F4] p-4 text-sm text-[#9E0B22]"
        >
          Gagal memuat pemesanan: {error}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-[#FDF2F4] p-4 text-sm text-[#9E0B22]"
        >
          Gagal memproses aksi: {actionError}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center space-y-2">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-[#FDF2F4] border-t-[#C8102E]" />
            <p className="text-sm text-[#475569]">Memuat daftar pemesanan...</p>
          </div>
        ) : error ? null : rows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-[#0F172A]">Pemesanan tidak ditemukan</p>
            <p className="mt-1 text-sm text-[#475569]">
              Coba ubah kata kunci pencarian atau filter status.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs uppercase tracking-wide text-[#475569]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">ID / Tanggal</th>
                    <th className="px-4 py-3 font-semibold">Pemesan / Anggota</th>
                    <th className="px-4 py-3 font-semibold">Unit & Rute</th>
                    <th className="px-4 py-3 font-semibold">Kursi</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right">
                      <span className="sr-only">Detail</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {rows.map((item) => {
                    const date = item.createdAt || item.tanggalPemesanan || item.tanggal;
                    const people = item.detailPenumpang || item.penumpang || [];
                    const asal = item.halteAsal || item.halteNaik;
                    const tujuan = item.halteTujuan || item.halteTurun;
                    return (
                      <tr key={item.id} className="transition-colors hover:bg-[#FDF2F4]/40">
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <Link
                            to={`/pemesanan/${item.id}`}
                            className="font-bold text-[#C8102E] hover:text-[#9E0B22] hover:underline"
                          >
                            #{item.id}
                          </Link>
                          <div className="mt-0.5 text-xs text-[#475569]">
                            {date
                              ? new Date(date).toLocaleString("id-ID", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })
                              : "Tanggal tidak tersedia"}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-[#0F172A]">
                            {item.namaPemesan ||
                              people[0]?.namaPenumpang ||
                              people[0]?.nama ||
                              "—"}
                          </span>
                          <div className="mt-0.5 text-xs text-[#475569]">
                            {people.length || item.jumlahKursi || 0} anggota
                          </div>
                        </td>
                        <td className="min-w-52 px-4 py-3.5">
                          <div className="font-medium text-[#0F172A]">
                            {asal?.namaHalte || "—"}{" "}
                            <span className="font-bold text-[#C8102E]">→</span>{" "}
                            {tujuan?.namaHalte || "—"}
                          </div>
                          <div className="mt-1">
                            <span className="inline-block rounded bg-[#C8102E] px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                              {item.buggy?.namaBuggy || item.buggy?.kodeBuggy || "Buggy"}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#0F172A]">
                          {item.jumlahKursi ?? people.length} kursi
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={item.status || "—"} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/pemesanan/${item.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
                            >
                              Detail <span aria-hidden="true">→</span>
                            </Link>
                            {item.status === "DIAJUKAN" && (
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => handleDelete(item)}
                                className="rounded-lg border border-red-200 bg-[#FDF2F4] px-2.5 py-1.5 text-xs font-semibold text-[#C8102E] transition-colors hover:bg-red-100 disabled:opacity-50"
                              >
                                {deletingId === item.id ? "Menghapus..." : "Hapus"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <PaginationBar
              page={page}
              totalPages={pageCount}
              totalItems={pagination.total}
              currentCount={rows.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </section>
  );
}

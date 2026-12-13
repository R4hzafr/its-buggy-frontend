import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, unwrap } from "../lib/api";
import StatusBadge from "../components/StatusBadge";

const PAGE_SIZE = 10;
const fieldClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100";

export default function DaftarPemesananPage() {
  const [rows, setRows] = useState([]);
  const [buggies, setBuggies] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("SEMUA");
  const [buggyId, setBuggyId] = useState("");
  const [sort, setSort] = useState("createdAt:desc");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    api("/options/buggy").then((body) => {
      const result = unwrap(body);
      if (active) setBuggies(Array.isArray(result) ? result : result?.items || []);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const [sortBy, order] = sort.split(":");
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), sort: sortBy, order });
    if (search.trim()) params.set("search", search.trim());
    if (status !== "SEMUA") params.set("status", status);
    if (buggyId) params.set("buggyId", buggyId);
    api(`/pemesanan?${params}`)
      .then((body) => {
        const result = unwrap(body);
        const list = Array.isArray(result) ? result : result?.items || result?.data || result?.pemesanan || [];
        if (!active) return;
        setRows(Array.isArray(list) ? list : []);
        const meta = body?.meta || result?.pagination || result?.meta || result;
        const total = Number(meta?.total ?? meta?.totalItems ?? list.length);
        setPagination({ total, totalPages: Number(meta?.totalPages ?? meta?.lastPage ?? Math.max(1, Math.ceil(total / PAGE_SIZE))) });
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [search, status, buggyId, sort, page]);

  const changeFilter = (setter) => (value) => { setter(value); setPage(1); };
  const pageCount = Math.max(1, pagination.totalPages);

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-medium text-sky-700">Operasional</p><h1 className="text-2xl font-bold text-slate-900">Daftar Pemesanan</h1><p className="mt-1 text-sm text-slate-500">Cari dan pantau status perjalanan buggy.</p></div>
        <Link to="/pemesanan/tambah" className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800">+ Buat pemesanan</Link>
      </header>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-medium text-slate-700">Cari nama / NRP<input value={search} onChange={(e) => changeFilter(setSearch)(e.target.value)} placeholder="Ketik nama atau NRP" className={fieldClass} /></label>
        <label className="text-sm font-medium text-slate-700">Status<select value={status} onChange={(e) => changeFilter(setStatus)(e.target.value)} className={fieldClass}><option value="SEMUA">Semua status</option><option value="DIAJUKAN">Diajukan</option><option value="DISETUJUI">Disetujui</option><option value="DITOLAK">Ditolak</option><option value="SELESAI">Selesai</option></select></label>
        <label className="text-sm font-medium text-slate-700">Unit buggy<select value={buggyId} onChange={(e) => changeFilter(setBuggyId)(e.target.value)} className={fieldClass}><option value="">Semua buggy</option>{buggies.map((b) => <option key={b.id} value={b.id}>{b.namaBuggy || b.kodeBuggy || `Buggy #${b.id}`}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Urutkan<select value={sort} onChange={(e) => changeFilter(setSort)(e.target.value)} className={fieldClass}><option value="createdAt:desc">Terbaru</option><option value="createdAt:asc">Terlama</option><option value="jumlahKursi:desc">Kursi terbanyak</option><option value="jumlahKursi:asc">Kursi tersedikit</option></select></label>
      </div>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">Gagal memuat pemesanan: {error}</div>}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? <p className="p-8 text-center text-sm text-slate-500">Memuat daftar pemesanan...</p> : error ? null : rows.length === 0 ? <div className="p-10 text-center"><p className="font-semibold text-slate-800">Pemesanan tidak ditemukan</p><p className="mt-1 text-sm text-slate-500">Coba ubah kata kunci atau filter.</p></div> : <>
          <div className="overflow-x-auto"><table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3 font-semibold">ID / Tanggal</th><th className="px-4 py-3 font-semibold">Pemesan / Anggota</th><th className="px-4 py-3 font-semibold">Rute</th><th className="px-4 py-3 font-semibold">Kursi</th><th className="px-4 py-3 font-semibold">Status</th><th className="px-4 py-3"><span className="sr-only">Detail</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">{rows.map((item) => {
              const date = item.createdAt || item.tanggalPemesanan || item.tanggal;
              const people = item.detailPenumpang || item.penumpang || [];
              const asal = item.halteAsal || item.halteNaik;
              const tujuan = item.halteTujuan || item.halteTurun;
              return <tr key={item.id} className="hover:bg-slate-50"><td className="whitespace-nowrap px-4 py-3"><Link to={`/pemesanan/${item.id}`} className="font-semibold text-sky-700 hover:underline">#{item.id}</Link><div className="mt-1 text-xs text-slate-500">{date ? new Date(date).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "Tanggal tidak tersedia"}</div></td><td className="px-4 py-3"><span className="font-medium text-slate-800">{item.namaPemesan || people[0]?.namaPenumpang || people[0]?.nama || "—"}</span><div className="mt-1 text-xs text-slate-500">{people.length || item.jumlahKursi || 0} anggota</div></td><td className="min-w-52 px-4 py-3"><div className="font-medium text-slate-800">{asal?.namaHalte || "—"} <span className="text-slate-400">→</span> {tujuan?.namaHalte || "—"}</div><div className="mt-1 text-xs text-slate-500">{item.buggy?.namaBuggy || item.buggy?.kodeBuggy || "Buggy belum ditentukan"}</div></td><td className="whitespace-nowrap px-4 py-3 text-slate-700">{item.jumlahKursi ?? people.length} kursi</td><td className="px-4 py-3"><StatusBadge status={item.status || "—"} /></td><td className="whitespace-nowrap px-4 py-3 text-right"><Link to={`/pemesanan/${item.id}`} className="font-semibold text-sky-700 hover:underline">Detail <span aria-hidden="true">→</span></Link></td></tr>;
            })}</tbody>
          </table></div>
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-600"><span>Menampilkan {pagination.total ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min((page - 1) * PAGE_SIZE + rows.length, pagination.total)} dari {pagination.total} pemesanan</span><div className="flex items-center gap-2"><button type="button" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40">Sebelumnya</button><span>Halaman {page} / {pageCount}</span><button type="button" disabled={page === pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40">Berikutnya</button></div></footer>
        </>}
      </div>
    </section>
  );
}

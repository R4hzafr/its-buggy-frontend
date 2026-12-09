import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PaginationBar from '../components/PaginationBar';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const STATUS_OPTIONS = [
  { value: '', label: 'Semua Status' },
  { value: 'DIAJUKAN', label: 'DIAJUKAN' },
  { value: 'DISETUJUI', label: 'DISETUJUI' },
  { value: 'DITOLAK', label: 'DITOLAK' },
  { value: 'SELESAI', label: 'SELESAI' },
];

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Terbaru' },
  { value: 'createdAt:asc', label: 'Terlama' },
  { value: 'jumlahKursi:desc', label: 'Kursi Terbanyak' },
  { value: 'jumlahKursi:asc', label: 'Kursi Tersedikit' },
];

const STATUS_BADGE_MAP = {
  DIAJUKAN: 'bg-amber-100 text-amber-800 border-amber-200',
  DISETUJUI: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  DITOLAK: 'bg-red-100 text-red-800 border-red-200',
  SELESAI: 'bg-sky-100 text-sky-800 border-sky-200',
};

function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function fetchJson(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok || payload?.status === false) {
    throw new Error(payload?.message || `Permintaan gagal (HTTP ${res.status})`);
  }

  return payload;
}

export default function DaftarPemesananPage() {
  // Filter, search, sort & pagination state
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [buggyFilter, setBuggyFilter] = useState('');
  const [sortValue, setSortValue] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Data state
  const [items, setItems] = useState([]);
  const [metadata, setMetadata] = useState({
    currentPage: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 1,
  });
  const [buggyOptions, setBuggyOptions] = useState([]);
  const [halteOptions, setHalteOptions] = useState([]);

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  // Edit modal state (khusus status DIAJUKAN)
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({
    namaPemesan: '',
    buggyId: '',
    halteAsalId: '',
    halteTujuanId: '',
    penumpang: [{ nama: '', nrp: '' }],
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');

  // Debounce input pencarian
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Ambil opsi dropdown Buggy & Halte dari backend
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [buggyRes, halteRes] = await Promise.allSettled([
          fetchJson('/options/buggy'),
          fetchJson('/options/halte'),
        ]);

        if (buggyRes.status === 'fulfilled') {
          const list = Array.isArray(buggyRes.value)
            ? buggyRes.value
            : buggyRes.value?.data || [];
          setBuggyOptions(list);
        }

        if (halteRes.status === 'fulfilled') {
          const list = Array.isArray(halteRes.value)
            ? halteRes.value
            : halteRes.value?.data || [];
          setHalteOptions(list);
        }
      } catch {
        // Dropdown gagal tidak memblokir halaman utama
      }
    };

    loadOptions();
  }, []);

  const loadPemesanan = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [sortBy, sortOrder] = sortValue.split(':');
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        sortOrder,
      });

      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (buggyFilter) params.set('buggyId', buggyFilter);

      const res = await fetchJson(`/pemesanan?${params.toString()}`);

      const list = Array.isArray(res) ? res : res?.data || [];
      const meta = res?.metadata || res?.meta || {};

      setItems(list);
      setMetadata({
        currentPage: meta.currentPage ?? meta.page ?? page,
        limit: meta.limit ?? limit,
        totalItems: meta.totalItems ?? meta.total ?? list.length,
        totalPages:
          meta.totalPages ??
          Math.max(Math.ceil((meta.totalItems ?? meta.total ?? list.length) / limit), 1),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data pemesanan');
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, statusFilter, buggyFilter, sortValue]);

  useEffect(() => {
    loadPemesanan();
  }, [loadPemesanan]);

  const handleResetFilters = () => {
    setSearchInput('');
    setSearch('');
    setStatusFilter('');
    setBuggyFilter('');
    setSortValue('createdAt:desc');
    setPage(1);
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus pemesanan #${item.id} atas nama "${item.namaPemesan}"?`,
    );
    if (!confirmed) return;

    setDeletingId(item.id);
    setActionError('');
    setActionSuccess('');

    try {
      await fetchJson(`/pemesanan/${item.id}`, { method: 'DELETE' });
      setActionSuccess(`Pemesanan #${item.id} berhasil dihapus.`);
      await loadPemesanan();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menghapus pemesanan');
    } finally {
      setDeletingId(null);
    }
  };

  const openEditModal = async (item) => {
    setEditError('');
    setActionError('');
    setActionSuccess('');
    setEditingItem(item);

    // Isi awal dari baris tabel, lalu sinkronkan detail lengkap jika tersedia
    const initialPenumpang = (item.detailPenumpang || item.penumpang || []).map((p) => ({
      nama: p.namaPenumpang || p.nama || '',
      nrp: p.nrp || '',
    }));

    setEditForm({
      namaPemesan: item.namaPemesan || '',
      buggyId: String(item.buggyId || item.buggy?.id || ''),
      halteAsalId: String(item.halteAsalId || item.halteAsal?.id || item.halteNaik?.id || ''),
      halteTujuanId: String(
        item.halteTujuanId || item.halteTujuan?.id || item.halteTurun?.id || '',
      ),
      penumpang: initialPenumpang.length > 0 ? initialPenumpang : [{ nama: '', nrp: '' }],
    });

    try {
      const detailRes = await fetchJson(`/pemesanan/${item.id}`);
      const detail = detailRes?.data || detailRes;
      const detailPenumpang = (detail.detailPenumpang || detail.penumpang || []).map((p) => ({
        nama: p.namaPenumpang || p.nama || '',
        nrp: p.nrp || '',
      }));

      setEditForm({
        namaPemesan: detail.namaPemesan || '',
        buggyId: String(detail.buggyId || detail.buggy?.id || ''),
        halteAsalId: String(
          detail.halteAsalId || detail.halteAsal?.id || detail.halteNaik?.id || '',
        ),
        halteTujuanId: String(
          detail.halteTujuanId || detail.halteTujuan?.id || detail.halteTurun?.id || '',
        ),
        penumpang: detailPenumpang.length > 0 ? detailPenumpang : [{ nama: '', nrp: '' }],
      });
    } catch {
      // Gunakan data awal dari tabel jika fetch detail gagal
    }
  };

  const handleEditPenumpangChange = (index, field, value) => {
    setEditForm((prev) => ({
      ...prev,
      penumpang: prev.penumpang.map((row, idx) =>
        idx === index ? { ...row, [field]: value } : row,
      ),
    }));
  };

  const handleAddEditPenumpang = () => {
    setEditForm((prev) => ({
      ...prev,
      penumpang: [...prev.penumpang, { nama: '', nrp: '' }],
    }));
  };

  const handleRemoveEditPenumpang = (index) => {
    if (editForm.penumpang.length <= 1) return;
    setEditForm((prev) => ({
      ...prev,
      penumpang: prev.penumpang.filter((_, idx) => idx !== index),
    }));
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;

    if (!editForm.namaPemesan.trim()) {
      setEditError('Nama pemesan wajib diisi.');
      return;
    }
    if (!editForm.buggyId || !editForm.halteAsalId || !editForm.halteTujuanId) {
      setEditError('Unit buggy, halte asal, dan halte tujuan wajib dipilih.');
      return;
    }
    if (editForm.halteAsalId === editForm.halteTujuanId) {
      setEditError('Halte asal dan halte tujuan tidak boleh sama.');
      return;
    }
    const invalidPassenger = editForm.penumpang.some((p) => !p.nama.trim() || !p.nrp.trim());
    if (invalidPassenger) {
      setEditError('Semua baris penumpang wajib memiliki nama dan NRP.');
      return;
    }

    setEditLoading(true);
    setEditError('');

    try {
      const payload = {
        namaPemesan: editForm.namaPemesan.trim(),
        buggyId: Number(editForm.buggyId),
        halteAsalId: Number(editForm.halteAsalId),
        halteTujuanId: Number(editForm.halteTujuanId),
        jumlahKursi: editForm.penumpang.length,
        detailPenumpang: editForm.penumpang.map((p) => ({
          nama: p.nama.trim(),
          namaPenumpang: p.nama.trim(),
          nrp: p.nrp.trim(),
        })),
      };

      await fetchJson(`/pemesanan/${editingItem.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      setEditingItem(null);
      setActionSuccess(`Pemesanan #${editingItem.id} berhasil diperbarui.`);
      await loadPemesanan();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Gagal memperbarui pemesanan');
    } finally {
      setEditLoading(false);
    }
  };

  const hasActiveFilter = Boolean(
    search || statusFilter || buggyFilter || sortValue !== 'createdAt:desc',
  );

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Daftar Pemesanan Buggy</h1>
          <p className="text-sm text-slate-600 mt-1">
            Kelola pengajuan pemesanan kursi shuttle kampus, filter status, dan pantau antrean.
          </p>
        </div>

        <Link
          to="/pemesanan/tambah"
          className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-950 transition-colors"
        >
          + Buat Pemesanan Baru
        </Link>
      </div>

      {/* Feedback Banner Aksi (Edit / Hapus) */}
      {actionSuccess && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between"
        >
          <span>{actionSuccess}</span>
          <button
            type="button"
            onClick={() => setActionSuccess('')}
            className="text-emerald-700 hover:text-emerald-900 font-semibold ml-4"
          >
            Tutup
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="text-red-700 hover:text-red-900 font-semibold ml-4"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Panel Kontrol Search, Filter & Sort */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="lg:col-span-2">
            <label htmlFor="search-pemesanan" className="block text-xs font-medium text-slate-600 mb-1">
              Cari Pemesan / Penumpang / NRP
            </label>
            <input
              id="search-pemesanan"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ketik nama atau NRP..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
            />
          </div>

          {/* Filter Status */}
          <div>
            <label htmlFor="filter-status" className="block text-xs font-medium text-slate-600 mb-1">
              Status Pemesanan
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Unit Buggy (dari API) */}
          <div>
            <label htmlFor="filter-buggy" className="block text-xs font-medium text-slate-600 mb-1">
              Unit Buggy
            </label>
            <select
              id="filter-buggy"
              value={buggyFilter}
              onChange={(e) => {
                setBuggyFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
            >
              <option value="">Semua Unit Buggy</option>
              {buggyOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.namaBuggy || b.kodeUnit || `Buggy #${b.id}`}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div>
            <label htmlFor="sort-pemesanan" className="block text-xs font-medium text-slate-600 mb-1">
              Urutkan
            </label>
            <select
              id="sort-pemesanan"
              value={sortValue}
              onChange={(e) => {
                setSortValue(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>Tampilkan per halaman:</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-blue-900 hover:underline"
            >
              Reset Semua Filter
            </button>
          )}
        </div>
      </section>

      {/* Konten Utama: Loading / Error / Empty / Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {loading ? (
          <div className="py-12 text-center space-y-2">
            <div className="inline-block h-7 w-7 animate-spin rounded-full border-4 border-slate-200 border-t-blue-900" />
            <p className="text-sm text-slate-500">Memuat daftar pemesanan...</p>
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center space-y-3">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={loadPemesanan}
              className="rounded-md bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              Coba Lagi
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-base font-semibold text-slate-700">
              {hasActiveFilter
                ? 'Tidak ada pemesanan yang cocok dengan pencarian atau filter.'
                : 'Belum ada data pemesanan.'}
            </p>
            <p className="text-sm text-slate-500">
              {hasActiveFilter
                ? 'Coba ubah kata kunci atau reset filter untuk melihat semua data.'
                : 'Klik tombol "+ Buat Pemesanan Baru" untuk mengajukan reservasi buggy.'}
            </p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset Filter
              </button>
            ) : (
              <Link
                to="/pemesanan/tambah"
                className="inline-block rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-950"
              >
                + Buat Pemesanan Baru
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-3 font-semibold">ID</th>
                    <th className="px-3 py-3 font-semibold">Pemesan & Penumpang</th>
                    <th className="px-3 py-3 font-semibold">Unit Buggy</th>
                    <th className="px-3 py-3 font-semibold">Rute Halte</th>
                    <th className="px-3 py-3 font-semibold text-center">Kursi</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-3 py-3 font-semibold">Waktu Ajuan</th>
                    <th className="px-3 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const penumpangList = item.detailPenumpang || item.penumpang || [];
                    const halteAsal =
                      (item.halteAsal || item.halteNaik)?.namaHalte || '-';
                    const halteTujuan =
                      (item.halteTujuan || item.halteTurun)?.namaHalte || '-';
                    const badgeClass =
                      STATUS_BADGE_MAP[item.status] ||
                      'bg-slate-100 text-slate-700 border-slate-200';
                    const isDiajukan = item.status === 'DIAJUKAN';

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-3 py-3 font-mono text-xs font-semibold text-slate-700">
                          #{item.id}
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-slate-800">{item.namaPemesan}</div>
                          {penumpangList.length > 0 && (
                            <div className="text-xs text-slate-500 mt-0.5">
                              {penumpangList
                                .slice(0, 2)
                                .map((p) => `${p.namaPenumpang || p.nama} (${p.nrp})`)
                                .join(', ')}
                              {penumpangList.length > 2 &&
                                ` +${penumpangList.length - 2} lainnya`}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          <div className="font-medium">
                            {item.buggy?.namaBuggy || item.buggy?.kodeUnit || '-'}
                          </div>
                          {item.buggy?.slotTersedia != null && (
                            <div className="text-xs text-slate-500">
                              Sisa slot: {item.buggy.slotTersedia}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          <span className="font-medium">{halteAsal}</span>
                          <span className="mx-1.5 text-slate-400">→</span>
                          <span className="font-medium">{halteTujuan}</span>
                        </td>
                        <td className="px-3 py-3 text-center font-semibold text-slate-800">
                          {item.jumlahKursi}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(item.createdAt)}
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/pemesanan/${item.id}`}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Detail
                            </Link>
                            {isDiajukan && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === item.id}
                                  onClick={() => handleDelete(item)}
                                  className="rounded-md border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                                >
                                  {deletingId === item.id ? 'Menghapus...' : 'Hapus'}
                                </button>
                              </>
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
              page={metadata.currentPage}
              totalPages={metadata.totalPages}
              totalItems={metadata.totalItems}
              limit={metadata.limit}
              onPageChange={(nextPage) => setPage(nextPage)}
              disabled={loading}
            />
          </>
        )}
      </section>

      {/* Modal Edit Pemesanan (Hanya untuk status DIAJUKAN) */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Edit Pemesanan #{editingItem.id}
              </h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-sm font-semibold text-slate-500 hover:text-slate-800"
              >
                ✕ Tutup
              </button>
            </div>

            {editError && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nama Pemesan
                </label>
                <input
                  type="text"
                  value={editForm.namaPemesan}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, namaPemesan: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Unit Buggy
                  </label>
                  <select
                    value={editForm.buggyId}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, buggyId: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Pilih Buggy</option>
                    {buggyOptions.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.namaBuggy || b.kodeUnit} (Sisa: {b.slotTersedia ?? '-'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Halte Asal
                  </label>
                  <select
                    value={editForm.halteAsalId}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, halteAsalId: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Pilih Halte Asal</option>
                    {halteOptions.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.namaHalte}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Halte Tujuan
                  </label>
                  <select
                    value={editForm.halteTujuanId}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, halteTujuanId: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Pilih Halte Tujuan</option>
                    {halteOptions.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.namaHalte}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-slate-700">
                    Daftar Penumpang ({editForm.penumpang.length} kursi)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddEditPenumpang}
                    className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-blue-900 hover:bg-slate-200"
                  >
                    + Tambah Penumpang
                  </button>
                </div>

                <div className="space-y-2">
                  {editForm.penumpang.map((p, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Nama penumpang"
                        value={p.nama}
                        onChange={(e) =>
                          handleEditPenumpangChange(idx, 'nama', e.target.value)
                        }
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        required
                      />
                      <input
                        type="text"
                        placeholder="NRP / NIP"
                        value={p.nrp}
                        onChange={(e) =>
                          handleEditPenumpangChange(idx, 'nrp', e.target.value)
                        }
                        className="w-40 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                        required
                      />
                      <button
                        type="button"
                        disabled={editForm.penumpang.length <= 1}
                        onClick={() => handleRemoveEditPenumpang(idx)}
                        className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-950 disabled:opacity-50"
                >
                  {editLoading ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

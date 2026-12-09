import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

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

export default function FormPemesananPage() {
  const navigate = useNavigate();

  // Dropdown options dari API
  const [buggyOptions, setBuggyOptions] = useState([]);
  const [halteOptions, setHalteOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState('');

  // Form Induk (Pemesanan)
  const [namaPemesan, setNamaPemesan] = useState('');
  const [buggyId, setBuggyId] = useState('');
  const [halteAsalId, setHalteAsalId] = useState('');
  const [halteTujuanId, setHalteTujuanId] = useState('');

  // Form Detail Dinamis (DetailPenumpang)
  const [penumpang, setPenumpang] = useState([{ nama: '', nrp: '' }]);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadOptions = useCallback(async () => {
    setOptionsLoading(true);
    setOptionsError('');

    try {
      const [buggyRes, halteRes] = await Promise.all([
        fetchJson('/options/buggy'),
        fetchJson('/options/halte'),
      ]);

      const buggies = Array.isArray(buggyRes) ? buggyRes : buggyRes?.data || [];
      const haltes = Array.isArray(halteRes) ? halteRes : halteRes?.data || [];

      setBuggyOptions(buggies);
      setHalteOptions(haltes);
    } catch (err) {
      setOptionsError(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil pilihan Buggy & Halte dari server.',
      );
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const jumlahKursi = penumpang.length;
  const selectedBuggy = buggyOptions.find((b) => String(b.id) === String(buggyId));
  const isSlotInsufficient =
    selectedBuggy &&
    selectedBuggy.slotTersedia != null &&
    jumlahKursi > Number(selectedBuggy.slotTersedia);

  const handlePenumpangChange = (index, field, value) => {
    setPenumpang((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
  };

  const handleAddPenumpang = () => {
    setPenumpang((prev) => [...prev, { nama: '', nrp: '' }]);
  };

  const handleRemovePenumpang = (index) => {
    if (penumpang.length <= 1) return;
    setPenumpang((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitError('');

    if (!namaPemesan.trim()) {
      setSubmitError('Nama pemesan wajib diisi.');
      return;
    }
    if (!buggyId) {
      setSubmitError('Silakan pilih unit buggy terlebih dahulu.');
      return;
    }
    if (!halteAsalId || !halteTujuanId) {
      setSubmitError('Halte asal dan halte tujuan wajib dipilih.');
      return;
    }
    if (halteAsalId === halteTujuanId) {
      setSubmitError('Halte asal dan halte tujuan tidak boleh sama.');
      return;
    }

    const hasEmptyRow = penumpang.some((p) => !p.nama.trim() || !p.nrp.trim());
    if (hasEmptyRow) {
      setSubmitError('Semua baris penumpang wajib diisi Nama Lengkap dan NRP/NIP.');
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        namaPemesan: namaPemesan.trim(),
        buggyId: Number(buggyId),
        halteAsalId: Number(halteAsalId),
        halteTujuanId: Number(halteTujuanId),
        jumlahKursi,
        detailPenumpang: penumpang.map((p) => ({
          nama: p.nama.trim(),
          namaPenumpang: p.nama.trim(),
          nrp: p.nrp.trim(),
        })),
      };

      const res = await fetchJson('/pemesanan', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const created = res?.data || res;
      if (created?.id) {
        navigate(`/pemesanan/${created.id}`);
      } else {
        navigate('/pemesanan');
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Gagal mengirim pengajuan pemesanan.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header & Navigasi Kembali */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link to="/pemesanan" className="text-sm font-medium text-blue-900 hover:underline">
            ← Kembali ke Daftar Pemesanan
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Form Pengajuan Pemesanan Buggy
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pilih unit buggy, halte rute, dan daftarkan seluruh anggota penumpang dalam satu pengajuan.
          </p>
        </div>
      </div>

      {optionsLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2 shadow-sm">
          <div className="inline-block h-7 w-7 animate-spin rounded-full border-4 border-slate-200 border-t-blue-900" />
          <p className="text-sm text-slate-500">Memuat pilihan Buggy dan Halte...</p>
        </div>
      ) : optionsError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
          <p className="text-sm font-medium text-red-700">{optionsError}</p>
          <button
            type="button"
            onClick={loadOptions}
            className="rounded-md bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            Muat Ulang Pilihan
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-6"
        >
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
            >
              <strong>Pengajuan gagal:</strong> {submitError}
            </div>
          )}

          {/* Bagian 1: Data Induk Pemesanan */}
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-800 border-b border-slate-200 pb-2">
              1. Informasi Pemesanan & Rute
            </h2>

            <div>
              <label
                htmlFor="nama-pemesan"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Nama Pemesan / Penanggung Jawab <span className="text-red-500">*</span>
              </label>
              <input
                id="nama-pemesan"
                type="text"
                value={namaPemesan}
                onChange={(e) => setNamaPemesan(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                required
              />
            </div>

            <div>
              <label
                htmlFor="pilih-buggy"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Pilih Unit Buggy <span className="text-red-500">*</span>
              </label>
              <select
                id="pilih-buggy"
                value={buggyId}
                onChange={(e) => setBuggyId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                required
              >
                <option value="">-- Pilih Unit Buggy --</option>
                {buggyOptions.map((b) => {
                  const label = b.namaBuggy || b.kodeUnit || `Buggy #${b.id}`;
                  const slotInfo =
                    b.slotTersedia != null
                      ? ` — Sisa ${b.slotTersedia}${b.kapasitasMaks != null ? `/${b.kapasitasMaks}` : ''} kursi`
                      : '';
                  return (
                    <option key={b.id} value={b.id}>
                      {label}
                      {slotInfo}
                    </option>
                  );
                })}
              </select>

              {selectedBuggy && (
                <div
                  className={`mt-2 rounded-lg border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
                    isSlotInsufficient
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>
                    Unit terpilih:{' '}
                    <strong>{selectedBuggy.namaBuggy || selectedBuggy.kodeUnit}</strong> | Sisa
                    kursi aktif:{' '}
                    <strong>
                      {selectedBuggy.slotTersedia ?? '-'}
                      {selectedBuggy.kapasitasMaks != null
                        ? ` / ${selectedBuggy.kapasitasMaks}`
                        : ''}
                    </strong>
                  </span>
                  {isSlotInsufficient && (
                    <span className="font-semibold">
                      Peringatan: Jumlah kursi ({jumlahKursi}) melebihi sisa slot saat ini.
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="halte-asal"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Halte Asal (Naik) <span className="text-red-500">*</span>
                </label>
                <select
                  id="halte-asal"
                  value={halteAsalId}
                  onChange={(e) => setHalteAsalId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                  required
                >
                  <option value="">-- Pilih Halte Asal --</option>
                  {halteOptions.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.kodeHalte ? `[${h.kodeHalte}] ` : ''}
                      {h.namaHalte}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="halte-tujuan"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Halte Tujuan (Turun) <span className="text-red-500">*</span>
                </label>
                <select
                  id="halte-tujuan"
                  value={halteTujuanId}
                  onChange={(e) => setHalteTujuanId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                  required
                >
                  <option value="">-- Pilih Halte Tujuan --</option>
                  {halteOptions.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.kodeHalte ? `[${h.kodeHalte}] ` : ''}
                      {h.namaHalte}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Bagian 2: Detail Penumpang Dinamis */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <div>
                <h2 className="text-base font-semibold text-slate-800">
                  2. Daftar Anggota Penumpang
                </h2>
                <p className="text-xs text-slate-500">
                  Jumlah kursi dihitung otomatis dari banyaknya baris penumpang.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-900">
                  Total: {jumlahKursi} Kursi
                </span>
                <button
                  type="button"
                  onClick={handleAddPenumpang}
                  className="rounded-lg bg-slate-100 border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 transition-colors"
                >
                  + Tambah Penumpang
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {penumpang.map((row, index) => (
                <div
                  key={index}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                >
                  <span className="text-xs font-semibold text-slate-500 sm:w-6">
                    #{index + 1}
                  </span>
                  <input
                    type="text"
                    placeholder="Nama Lengkap Penumpang"
                    value={row.nama}
                    onChange={(e) => handlePenumpangChange(index, 'nama', e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                    required
                  />
                  <input
                    type="text"
                    placeholder="NRP / NIP"
                    value={row.nrp}
                    onChange={(e) => handlePenumpangChange(index, 'nrp', e.target.value)}
                    className="sm:w-44 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono text-slate-800 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                    required
                  />
                  <button
                    type="button"
                    disabled={penumpang.length <= 1}
                    onClick={() => handleRemovePenumpang(index)}
                    className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Tombol Submit */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <Link
              to="/pemesanan"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-950 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Mengirim Pengajuan...' : `Ajukan Pemesanan (${jumlahKursi} Kursi)`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

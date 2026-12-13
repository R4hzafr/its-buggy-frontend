import { useCallback, useEffect, useState } from "react";
import { api, unwrap } from "../lib/api";

const fieldClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100";

const EMPTY_FORM = { kodeHalte: "", namaHalte: "", zona: "" };

function listFrom(body) {
  const value = unwrap(body);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
}

export default function KelolaHaltePage() {
  const [halteList, setHalteList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadHalte = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const body = await api("/halte");
      setHalteList(listFrom(body));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHalte();
  }, [loadHalte]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (h) => {
    setEditingId(h.id);
    setForm({
      kodeHalte: h.kodeHalte || "",
      namaHalte: h.namaHalte || "",
      zona: h.zona || "",
    });
    setFormError("");
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.kodeHalte.trim() || !form.namaHalte.trim() || !form.zona.trim()) {
      setFormError("Kode halte, nama halte, dan zona wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        kodeHalte: form.kodeHalte.trim().toUpperCase(),
        namaHalte: form.namaHalte.trim(),
        zona: form.zona.trim(),
      };
      if (editingId) {
        await api(`/halte/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await api("/halte", { method: "POST", body: JSON.stringify(payload) });
      }
      setShowForm(false);
      await loadHalte();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (h) => {
    if (!window.confirm(`Hapus halte ${h.kodeHalte} (${h.namaHalte})?`)) return;
    setError("");
    try {
      await api(`/halte/${h.id}`, { method: "DELETE" });
      await loadHalte();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-sky-700">Master Data</p>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Master Halte Kampus</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola daftar titik naik dan turun buggy car di area kampus ITS.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
        >
          + Tambah halte
        </button>
      </header>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-sky-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? "Edit Halte" : "Tambah Halte Baru"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-sm text-slate-500 hover:text-slate-700"
            >
              Tutup
            </button>
          </div>

          {formError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-medium text-slate-700">
              Kode Halte
              <input
                required
                value={form.kodeHalte}
                onChange={(e) => setForm((p) => ({ ...p, kodeHalte: e.target.value }))}
                placeholder="Contoh: FAS"
                className={fieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Nama Halte
              <input
                required
                value={form.namaHalte}
                onChange={(e) => setForm((p) => ({ ...p, namaHalte: e.target.value }))}
                placeholder="Contoh: Kantin Pusat"
                className={fieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Zona
              <input
                required
                value={form.zona}
                onChange={(e) => setForm((p) => ({ ...p, zona: e.target.value }))}
                placeholder="Contoh: Akademik / Fasilitas"
                className={fieldClass}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : editingId ? "Simpan perubahan" : "Tambah halte"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Memuat data halte...</p>
        ) : halteList.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-slate-800">Belum ada data halte</p>
            <p className="mt-1 text-sm text-slate-500">Klik tombol Tambah halte untuk menambahkan titik henti.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Kode</th>
                  <th className="px-4 py-3 font-semibold">Nama Halte</th>
                  <th className="px-4 py-3 font-semibold">Zona</th>
                  <th className="px-4 py-3 font-semibold">Dilalui Buggy</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {halteList.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-sky-800">
                      {h.kodeHalte}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{h.namaHalte}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{h.zona}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {h._count?.ruteBuggy ?? (Array.isArray(h.ruteBuggy) ? h.ruteBuggy.length : 0)} unit
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(h)}
                          className="font-semibold text-sky-700 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(h)}
                          className="font-semibold text-red-700 hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

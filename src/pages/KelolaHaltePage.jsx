import { useCallback, useEffect, useState } from "react";
import { api, unwrap } from "../lib/api";

const fieldClass =
  "mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#C8102E] focus:bg-white focus:ring-2 focus:ring-red-100";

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
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C8102E]">
            Master Data • Campus Stops
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            KELOLA MASTER HALTE KAMPUS
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola daftar titik naik dan turun buggy car di area kampus ITS.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#9E0B22] transition-colors"
        >
          + Tambah Halte
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-[#FDF2F4] p-4 text-sm text-[#9E0B22]"
        >
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-[#E2E8F0] border-t-4 border-t-[#C8102E] bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
            <h2 className="text-base font-bold text-[#0F172A]">
              {editingId ? "Edit Halte" : "Tambah Halte Baru"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
            >
              ✕ Tutup
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-[#FDF2F4] p-3 text-sm text-[#9E0B22]"
            >
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-xs font-semibold text-[#475569]">
              Kode Halte
              <input
                required
                value={form.kodeHalte}
                onChange={(e) => setForm((p) => ({ ...p, kodeHalte: e.target.value }))}
                placeholder="Contoh: FAS"
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-[#475569]">
              Nama Halte
              <input
                required
                value={form.namaHalte}
                onChange={(e) => setForm((p) => ({ ...p, namaHalte: e.target.value }))}
                placeholder="Contoh: Kantin Pusat"
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-[#475569]">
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

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#C8102E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E0B22] disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : editingId ? "Simpan perubahan" : "Tambah halte"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center space-y-2">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-[#FDF2F4] border-t-[#C8102E]" />
            <p className="text-sm text-[#475569]">Memuat data halte...</p>
          </div>
        ) : halteList.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-[#0F172A]">Belum ada data halte</p>
            <p className="mt-1 text-sm text-[#475569]">
              Klik tombol Tambah Halte untuk menambahkan titik henti.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs uppercase tracking-wide text-[#475569]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Kode</th>
                  <th className="px-4 py-3 font-semibold">Nama Halte</th>
                  <th className="px-4 py-3 font-semibold">Zona</th>
                  <th className="px-4 py-3 font-semibold">Dilalui Buggy</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {halteList.map((h) => (
                  <tr key={h.id} className="hover:bg-[#FDF2F4]/40 transition-colors">
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-block rounded bg-[#C8102E] px-2 py-0.5 font-mono text-xs font-bold text-white">
                        {h.kodeHalte}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#0F172A]">{h.namaHalte}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[#475569]">{h.zona}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[#475569]">
                      {h._count?.ruteBuggy ??
                        (Array.isArray(h.ruteBuggy) ? h.ruteBuggy.length : 0)}{" "}
                      unit
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(h)}
                          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:border-[#C8102E] hover:text-[#C8102E]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(h)}
                          className="rounded-lg border border-red-200 bg-[#FDF2F4] px-2.5 py-1 text-xs font-semibold text-[#C8102E] hover:bg-red-100"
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

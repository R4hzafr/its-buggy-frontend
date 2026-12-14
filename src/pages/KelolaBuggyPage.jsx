import { useCallback, useEffect, useState } from "react";
import { api, unwrap } from "../lib/api";

const fieldClass =
  "mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#C8102E] focus:bg-white focus:ring-2 focus:ring-red-100";

const EMPTY_FORM = {
  kodeUnit: "",
  namaBuggy: "",
  kapasitasMaks: 6,
  slotTersedia: 6,
  statusAktif: true,
  halteIds: [],
};

function listFrom(body) {
  const value = unwrap(body);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
}

export default function KelolaBuggyPage() {
  const [buggies, setBuggies] = useState([]);
  const [halteList, setHalteList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [buggyBody, halteBody] = await Promise.all([
        api("/buggy"),
        api("/options/halte").catch(() => api("/halte")),
      ]);
      setBuggies(listFrom(buggyBody));
      setHalteList(listFrom(halteBody));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (buggy) => {
    const sortedRoutes = [...(buggy.ruteHalte || [])].sort(
      (a, b) => (a.urutanPemberhentian ?? 0) - (b.urutanPemberhentian ?? 0)
    );
    setEditingId(buggy.id);
    setForm({
      kodeUnit: buggy.kodeUnit || "",
      namaBuggy: buggy.namaBuggy || "",
      kapasitasMaks: Number(buggy.kapasitasMaks ?? 6),
      slotTersedia: Number(buggy.slotTersedia ?? 0),
      statusAktif: buggy.statusAktif !== false,
      halteIds: sortedRoutes.map((r) => r.halteId ?? r.halte?.id).filter(Boolean),
    });
    setFormError("");
    setShowForm(true);
  };

  const toggleHalte = (halteId) => {
    setForm((prev) => {
      const exists = prev.halteIds.includes(halteId);
      return {
        ...prev,
        halteIds: exists
          ? prev.halteIds.filter((id) => id !== halteId)
          : [...prev.halteIds, halteId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const kapasitas = Number(form.kapasitasMaks);
    const slot = editingId ? Number(form.slotTersedia) : kapasitas;
    if (!form.kodeUnit.trim() || !form.namaBuggy.trim()) {
      setFormError("Kode unit dan nama buggy wajib diisi.");
      return;
    }
    if (!Number.isInteger(kapasitas) || kapasitas <= 0) {
      setFormError("Kapasitas maksimal harus angka bulat lebih dari 0.");
      return;
    }
    if (slot < 0 || slot > kapasitas) {
      setFormError("Slot tersedia harus berada di antara 0 dan kapasitas maksimal.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        kodeUnit: form.kodeUnit.trim(),
        namaBuggy: form.namaBuggy.trim(),
        kapasitasMaks: kapasitas,
        slotTersedia: slot,
        statusAktif: Boolean(form.statusAktif),
        halteIds: form.halteIds,
      };
      if (editingId) {
        await api(`/buggy/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await api("/buggy", { method: "POST", body: JSON.stringify(payload) });
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (buggy) => {
    if (!window.confirm(`Hapus unit ${buggy.kodeUnit} (${buggy.namaBuggy})?`)) return;
    setError("");
    try {
      await api(`/buggy/${buggy.id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C8102E]">
            Master Data • Routes &amp; Fleet
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            KELOLA ARMADA BUGGY &amp; RUTE HALTE
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Atur unit buggy car, kapasitas kursi, dan daftar halte yang dilalui (relasi Many-to-Many).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#9E0B22] transition-colors"
        >
          + Tambah Buggy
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
              {editingId ? "Edit Unit Buggy" : "Tambah Unit Buggy Baru"}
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

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-semibold text-[#475569]">
              Kode Unit
              <input
                required
                value={form.kodeUnit}
                onChange={(e) => setForm((p) => ({ ...p, kodeUnit: e.target.value }))}
                placeholder="Contoh: B-05"
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-[#475569]">
              Nama Buggy
              <input
                required
                value={form.namaBuggy}
                onChange={(e) => setForm((p) => ({ ...p, namaBuggy: e.target.value }))}
                placeholder="Contoh: Buggy Merah"
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-[#475569]">
              Kapasitas Maks
              <input
                type="number"
                min="1"
                max="30"
                required
                value={form.kapasitasMaks}
                onChange={(e) =>
                  setForm((p) => ({ ...p, kapasitasMaks: Number(e.target.value) }))
                }
                className={fieldClass}
              />
            </label>
            {editingId ? (
              <label className="text-xs font-semibold text-[#475569]">
                Slot Tersedia
                <input
                  type="number"
                  min="0"
                  max={form.kapasitasMaks}
                  required
                  value={form.slotTersedia}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, slotTersedia: Number(e.target.value) }))
                  }
                  className={fieldClass}
                />
              </label>
            ) : (
              <div className="flex items-end pb-2 text-xs text-[#475569]">
                Slot awal otomatis mengikuti kapasitas maksimal.
              </div>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A]">
            <input
              type="checkbox"
              checked={form.statusAktif}
              onChange={(e) => setForm((p) => ({ ...p, statusAktif: e.target.checked }))}
              className="h-4 w-4 rounded border-[#E2E8F0] accent-[#C8102E]"
            />
            Armada aktif beroperasi
          </label>

          <div>
            <p className="text-xs font-semibold text-[#475569]">
              Rute Halte yang Dilewati (urut sesuai pilihan)
            </p>
            {halteList.length === 0 ? (
              <p className="mt-1 text-xs text-[#475569]">Belum ada data halte.</p>
            ) : (
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {halteList.map((h) => {
                  const idx = form.halteIds.indexOf(h.id);
                  const checked = idx !== -1;
                  return (
                    <label
                      key={h.id}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                        checked
                          ? "border-[#C8102E] bg-[#FDF2F4] text-[#9E0B22]"
                          : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#C8102E]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleHalte(h.id)}
                          className="h-4 w-4 rounded border-[#E2E8F0] accent-[#C8102E]"
                        />
                        <span className="font-medium">{h.namaHalte}</span>
                      </span>
                      {checked && (
                        <span className="rounded bg-[#C8102E] px-1.5 py-0.5 font-mono text-xs font-bold text-white">
                          #{idx + 1}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            )}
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
              {saving ? "Menyimpan..." : editingId ? "Simpan perubahan" : "Tambah buggy"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center space-y-2">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-[#FDF2F4] border-t-[#C8102E]" />
            <p className="text-sm text-[#475569]">Memuat data armada buggy...</p>
          </div>
        ) : buggies.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-[#0F172A]">Belum ada armada buggy</p>
            <p className="mt-1 text-sm text-[#475569]">
              Klik tombol Tambah Buggy untuk mulai menambahkan unit.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs uppercase tracking-wide text-[#475569]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Unit</th>
                  <th className="px-4 py-3 font-semibold">Slot Kursi</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Rute Halte</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {buggies.map((b) => {
                  const routes = [...(b.ruteHalte || [])].sort(
                    (a, c) => (a.urutanPemberhentian ?? 0) - (c.urutanPemberhentian ?? 0)
                  );
                  return (
                    <tr key={b.id} className="hover:bg-[#FDF2F4]/40 transition-colors">
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="inline-block rounded bg-[#C8102E] px-2 py-0.5 font-mono text-xs font-bold text-white">
                          {b.kodeUnit}
                        </span>
                        <div className="mt-1 font-semibold text-[#0F172A]">{b.namaBuggy}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono font-semibold text-[#0F172A]">
                        {b.slotTersedia} / {b.kapasitasMaks}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            b.statusAktif === false
                              ? "border border-[#E2E8F0] bg-slate-100 text-[#475569]"
                              : "border border-emerald-200 bg-emerald-50 text-[#15803D]"
                          }`}
                        >
                          {b.statusAktif === false ? "Nonaktif" : "Aktif"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {routes.length === 0 ? (
                          <span className="text-xs text-slate-400">Belum ada rute</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {routes.map((r, i) => (
                              <span
                                key={r.id ?? `${b.id}-${i}`}
                                className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs text-[#0F172A]"
                              >
                                <strong className="text-[#C8102E]">{i + 1}.</strong>{" "}
                                {r.halte?.namaHalte ||
                                  r.halte?.kodeHalte ||
                                  `Halte #${r.halteId}`}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(b)}
                            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:border-[#C8102E] hover:text-[#C8102E]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(b)}
                            className="rounded-lg border border-red-200 bg-[#FDF2F4] px-2.5 py-1 text-xs font-semibold text-[#C8102E] hover:bg-red-100"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

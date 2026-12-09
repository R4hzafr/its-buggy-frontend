import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, unwrap } from "../lib/api";

function listFrom(body) {
  const value = unwrap(body);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
}

const fieldClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100";

export default function FormPemesananPage() {
  const navigate = useNavigate();
  const [buggies, setBuggies] = useState([]);
  const [halte, setHalte] = useState([]);
  const [resourceError, setResourceError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ buggyId: "", halteAsalId: "", halteTujuanId: "", namaPemesan: "", jumlahKursi: 1, penumpang: [{ nama: "", nrp: "" }] });

  useEffect(() => {
    let active = true;
    Promise.all([api("/options/buggy"), api("/options/halte")])
      .then(([buggyBody, halteBody]) => {
        if (!active) return;
        setBuggies(listFrom(buggyBody));
        setHalte(listFrom(halteBody));
      })
      .catch((e) => active && setResourceError(e.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const availableBuggies = useMemo(() => buggies.filter((b) => b.aktif !== false && b.statusAktif !== false && b.status !== "NONAKTIF"), [buggies]);
  const selectedBuggy = availableBuggies.find((b) => String(b.id) === form.buggyId);
  const changeSeats = (value) => {
    const count = Math.max(1, Math.min(20, Number(value) || 1));
    setForm((current) => {
      const penumpang = Array.from({ length: count }, (_, i) => current.penumpang[i] || { nama: "", nrp: "" });
      return { ...current, jumlahKursi: count, penumpang };
    });
  };
  const updatePassenger = (index, key, value) => setForm((current) => ({
    ...current,
    penumpang: current.penumpang.map((person, i) => i === index ? { ...person, [key]: value } : person),
  }));
  const removePassenger = (index) => setForm((current) => {
    const penumpang = current.penumpang.filter((_, i) => i !== index);
    return { ...current, jumlahKursi: penumpang.length, penumpang };
  });
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const nrps = form.penumpang.map((p) => p.nrp.trim());
    if (nrps.some((nrp) => !nrp) || form.penumpang.some((p) => !p.nama.trim())) {
      setError("Nama dan NRP wajib diisi untuk setiap anggota.");
      return;
    }
    if (new Set(nrps).size !== nrps.length) {
      setError("NRP setiap anggota harus berbeda.");
      return;
    }
    if (form.halteAsalId === form.halteTujuanId) {
      setError("Halte asal dan tujuan harus berbeda.");
      return;
    }
    if (selectedBuggy?.slotTersedia != null && Number(selectedBuggy.slotTersedia) < form.jumlahKursi) {
      setError(`Sisa kursi buggy ini hanya ${selectedBuggy.slotTersedia}. Kurangi jumlah anggota atau pilih buggy lain.`);
      return;
    }

    setSubmitting(true);
    try {
      const body = await api("/pemesanan", {
        method: "POST",
        body: JSON.stringify({
          buggyId: Number(form.buggyId),
          halteAsalId: Number(form.halteAsalId),
          halteTujuanId: Number(form.halteTujuanId),
          namaPemesan: form.namaPemesan.trim() || form.penumpang[0].nama.trim(),
          jumlahKursi: Number(form.jumlahKursi),
          detailPenumpang: form.penumpang.map((p) => ({ namaPenumpang: p.nama.trim(), nrp: p.nrp.trim() })),
        }),
      });
      const result = unwrap(body);
      if (result?.id != null) navigate(`/pemesanan/${result.id}`);
      else navigate("/pemesanan");
    } catch (e) {
      const details = Array.isArray(e.details) ? e.details.map((item) => item.message || item.msg).filter(Boolean).join(" ") : "";
      setError(details ? `${e.message}: ${details}` : e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <header>
        <Link to="/pemesanan" className="text-sm font-medium text-sky-700 hover:underline">← Kembali ke daftar</Link>
        <p className="mt-4 text-sm font-medium text-sky-700">Pengajuan perjalanan</p>
        <h1 className="text-2xl font-bold text-slate-900">Buat Pemesanan</h1>
        <p className="mt-1 text-sm text-slate-500">Isi rute dan data seluruh penumpang. Pemesanan akan masuk dengan status diajukan.</p>
      </header>

      {resourceError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">Gagal memuat pilihan buggy atau halte: {resourceError}</div>}
      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {loading ? <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Memuat pilihan buggy dan halte...</div> : (
        <form onSubmit={submit} className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900">Rute perjalanan</h2>
            <p className="mt-1 text-sm text-slate-500">Pilih unit buggy dan halte keberangkatan.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Unit buggy
                <select required value={form.buggyId} onChange={(e) => setField("buggyId", e.target.value)} className={fieldClass}>
                  <option value="">Pilih unit buggy</option>
                  {availableBuggies.map((b) => <option key={b.id} value={b.id}>{b.namaBuggy || b.kodeBuggy || `Buggy #${b.id}`} — {b.slotTersedia ?? b.kapasitasMaks ?? "?"} kursi tersedia</option>)}
                </select>
                {availableBuggies.length === 0 && <span className="mt-1 block text-xs font-normal text-amber-700">Tidak ada buggy aktif yang tersedia.</span>}
                {selectedBuggy && <span className="mt-1 block text-xs font-normal text-slate-500">Sisa kursi: {selectedBuggy.slotTersedia ?? "informasi tidak tersedia"} / {selectedBuggy.kapasitasMaks ?? "—"}</span>}
              </label>
              <label className="text-sm font-medium text-slate-700">Halte asal
                <select required value={form.halteAsalId} onChange={(e) => setField("halteAsalId", e.target.value)} className={fieldClass}>
                  <option value="">Pilih halte asal</option>{halte.map((h) => <option key={h.id} value={h.id}>{h.namaHalte}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Halte tujuan
                <select required value={form.halteTujuanId} onChange={(e) => setField("halteTujuanId", e.target.value)} className={fieldClass}>
                  <option value="">Pilih halte tujuan</option>{halte.map((h) => <option key={h.id} value={h.id}>{h.namaHalte}</option>)}
                </select>
              </label>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><h2 className="text-lg font-semibold text-slate-900">Data penumpang</h2><p className="mt-1 text-sm text-slate-500">Jumlah anggota menentukan jumlah kursi yang dipesan.</p></div>
              <label className="text-sm font-medium text-slate-700">Jumlah anggota
                <input type="number" min="1" max="20" required value={form.jumlahKursi} onChange={(e) => changeSeats(e.target.value)} className={`${fieldClass} w-28`} />
              </label>
            </div>
            <label className="mt-4 block text-sm font-medium text-slate-700">Nama pemesan
              <input maxLength="120" autoComplete="name" value={form.namaPemesan} onChange={(e) => setField("namaPemesan", e.target.value)} placeholder="Kosongkan jika pemesan adalah anggota pertama" className={fieldClass} />
            </label>
            <div className="mt-4 space-y-3">
              {form.penumpang.map((person, index) => <fieldset key={index} className="rounded-lg border border-slate-200 p-4">
                <legend className="px-1 text-sm font-semibold text-slate-700">Anggota {index + 1}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700">Nama lengkap<input required maxLength="120" autoComplete="name" value={person.nama} onChange={(e) => updatePassenger(index, "nama", e.target.value)} placeholder="Nama sesuai identitas" className={fieldClass} /></label>
                  <label className="text-sm font-medium text-slate-700">NRP<input required maxLength="30" value={person.nrp} onChange={(e) => updatePassenger(index, "nrp", e.target.value)} placeholder="Nomor registrasi pokok" className={fieldClass} /></label>
                </div>
                {form.penumpang.length > 1 && <button type="button" onClick={() => removePassenger(index)} className="mt-3 text-sm font-medium text-red-700 hover:underline">Hapus anggota ini</button>}
              </fieldset>)}
            </div>
            <button type="button" onClick={() => changeSeats(form.jumlahKursi + 1)} disabled={form.jumlahKursi >= 20 || (selectedBuggy?.slotTersedia != null && form.jumlahKursi >= Number(selectedBuggy.slotTersedia))} className="mt-3 rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50">+ Tambah anggota</button>
          </section>

          <div className="flex flex-wrap justify-end gap-2">
            <Link to="/pemesanan" className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Batal</Link>
            <button type="submit" disabled={submitting || loading || !!resourceError || !availableBuggies.length || !halte.length} className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50">{submitting ? "Mengirim..." : "Ajukan pemesanan"}</button>
          </div>
        </form>
      )}
    </section>
  );
}

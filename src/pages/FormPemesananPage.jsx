import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, unwrap } from "../lib/api";
import { useAuth } from "../lib/auth";

function listFrom(body) {
  const value = unwrap(body);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
}

const fieldClass =
  "mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#C8102E] focus:bg-white focus:ring-2 focus:ring-red-100";

export default function FormPemesananPage() {
  const navigate = useNavigate();
  const { user, isSopir } = useAuth();
  const [buggies, setBuggies] = useState([]);
  const [halte, setHalte] = useState([]);
  const [resourceError, setResourceError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    buggyId: "",
    halteAsalId: "",
    halteTujuanId: "",
    namaPemesan: "",
    jumlahKursi: 1,
    penumpang: [{ nama: "", nrp: !isSopir && user?.nrp ? user.nrp : "" }],
  });

  useEffect(() => {
    let active = true;
    api("/options/buggy")
      .then((buggyBody) => {
        if (!active) return;
        setBuggies(listFrom(buggyBody));
      })
      .catch((e) => active && setResourceError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Muat daftar halte khusus sesuai jalur buggy yang dipilih (naik & turun wajib di halte rutenya)
  useEffect(() => {
    if (!form.buggyId) {
      setHalte([]);
      return;
    }
    let active = true;
    api(`/options/halte?buggyId=${encodeURIComponent(form.buggyId)}`)
      .then((halteBody) => {
        if (active) setHalte(listFrom(halteBody));
      })
      .catch((e) => active && setResourceError(e.message));
    return () => {
      active = false;
    };
  }, [form.buggyId]);

  const availableBuggies = useMemo(
    () =>
      buggies.filter(
        (b) => b.aktif !== false && b.statusAktif !== false && b.status !== "NONAKTIF"
      ),
    [buggies]
  );
  const selectedBuggy = availableBuggies.find((b) => String(b.id) === form.buggyId);

  const changeSeats = (value) => {
    const count = Math.max(1, Math.min(20, Number(value) || 1));
    setForm((current) => {
      const penumpang = Array.from(
        { length: count },
        (_, i) => current.penumpang[i] || { nama: "", nrp: "" }
      );
      return { ...current, jumlahKursi: count, penumpang };
    });
  };

  const updatePassenger = (index, key, value) =>
    setForm((current) => ({
      ...current,
      penumpang: current.penumpang.map((person, i) =>
        i === index ? { ...person, [key]: value } : person
      ),
    }));

  const removePassenger = (index) =>
    setForm((current) => {
      const penumpang = current.penumpang.filter((_, i) => i !== index);
      return { ...current, jumlahKursi: penumpang.length, penumpang };
    });

  const setField = (key, value) =>
    setForm((current) => {
      if (key === "buggyId") {
        return { ...current, buggyId: value, halteAsalId: "", halteTujuanId: "" };
      }
      return { ...current, [key]: value };
    });

  const swapHalte = () =>
    setForm((current) => ({
      ...current,
      halteAsalId: current.halteTujuanId,
      halteTujuanId: current.halteAsalId,
    }));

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
    if (
      selectedBuggy?.slotTersedia != null &&
      Number(selectedBuggy.slotTersedia) < form.jumlahKursi
    ) {
      setError(
        `Sisa kursi buggy ini hanya ${selectedBuggy.slotTersedia}. Kurangi jumlah anggota atau pilih buggy lain.`
      );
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
          detailPenumpang: form.penumpang.map((p) => ({
            namaPenumpang: p.nama.trim(),
            nrp: p.nrp.trim(),
          })),
        }),
      });
      const result = unwrap(body);
      if (result?.id != null) navigate(`/pemesanan/${result.id}`);
      else navigate("/pemesanan");
    } catch (e) {
      const details = Array.isArray(e.details)
        ? e.details.map((item) => item.message || item.msg).filter(Boolean).join(" ")
        : "";
      setError(details ? `${e.message}: ${details}` : e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-5">
      <header>
        <Link
          to="/pemesanan"
          className="text-xs font-semibold text-[#C8102E] hover:text-[#9E0B22] hover:underline"
        >
          ← Kembali ke Daftar Pemesanan
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A]">
          BOOK CAMPUS BUGGY CAR
        </h1>
        <p className="mt-0.5 text-sm text-[#475569]">
          Pemesanan Shuttle Listrik Kampus ITS •{" "}
          <strong className="text-[#0F172A]">{availableBuggies.length} Armada Aktif</strong>
        </p>
      </header>

      {resourceError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-[#FDF2F4] p-4 text-sm text-[#9E0B22]"
        >
          Gagal memuat pilihan buggy atau halte: {resourceError}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center space-y-2 shadow-sm">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-[#FDF2F4] border-t-[#C8102E]" />
          <p className="text-sm text-[#475569]">Memuat pilihan buggy dan halte...</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* KOLOM KIRI: Quick Booking Form */}
          <form
            onSubmit={submit}
            className="lg:col-span-6 rounded-xl border border-[#E2E8F0] border-t-4 border-t-[#C8102E] bg-white p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDF2F4] text-sm">
                🚌
              </span>
              <h2 className="text-base font-bold text-[#0F172A]">Quick Booking</h2>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-[#FDF2F4] p-3 text-sm text-[#9E0B22]"
              >
                {error}
              </div>
            )}

            <label className="block text-xs font-semibold text-[#475569]">
              Unit Buggy
              <select
                required
                value={form.buggyId}
                onChange={(e) => setField("buggyId", e.target.value)}
                className={fieldClass}
              >
                <option value="">-- Pilih unit buggy --</option>
                {availableBuggies.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.namaBuggy || b.kodeBuggy || `Buggy #${b.id}`} —{" "}
                    {b.slotTersedia ?? b.kapasitasMaks ?? "?"} kursi tersedia
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#475569]">
                Halte Asal (Penjemputan)
                <select
                  required
                  disabled={!form.buggyId}
                  value={form.halteAsalId}
                  onChange={(e) => setField("halteAsalId", e.target.value)}
                  className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <option value="">
                    {form.buggyId ? "-- Pilih halte asal di rute buggy ini --" : "-- Pilih unit buggy terlebih dahulu --"}
                  </option>
                  {halte.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.urutanPemberhentian ? `${h.urutanPemberhentian}. ` : ""}
                      {h.namaHalte}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={swapHalte}
                  className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#475569] hover:border-[#C8102E] hover:text-[#C8102E]"
                >
                  ⇅ Tukar Halte
                </button>
              </div>

              <label className="block text-xs font-semibold text-[#475569]">
                Halte Tujuan
                <select
                  required
                  disabled={!form.buggyId}
                  value={form.halteTujuanId}
                  onChange={(e) => setField("halteTujuanId", e.target.value)}
                  className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <option value="">
                    {form.buggyId ? "-- Pilih halte tujuan di rute buggy ini --" : "-- Pilih unit buggy terlebih dahulu --"}
                  </option>
                  {halte.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.urutanPemberhentian ? `${h.urutanPemberhentian}. ` : ""}
                      {h.namaHalte}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-[11px] text-[#475569]">
                Naik dan turun penumpang wajib dilakukan di halte yang termasuk jalur unit buggy terpilih.
              </p>
            </div>

            <div className="border-t border-[#E2E8F0] pt-3 space-y-3">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">Data Penumpang</h3>
                  <p className="text-xs text-[#475569]">
                    Jumlah anggota menentukan jumlah kursi.
                  </p>
                </div>
                <label className="text-xs font-semibold text-[#475569]">
                  Jumlah Kursi
                  <input
                    type="number"
                    min="1"
                    max="20"
                    required
                    value={form.jumlahKursi}
                    onChange={(e) => changeSeats(e.target.value)}
                    className={`${fieldClass} w-20 text-center font-bold`}
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-[#475569]">
                Nama Pemesan
                <input
                  maxLength="120"
                  autoComplete="name"
                  value={form.namaPemesan}
                  onChange={(e) => setField("namaPemesan", e.target.value)}
                  placeholder="Kosongkan jika pemesan adalah anggota pertama"
                  className={fieldClass}
                />
              </label>

              <div className="space-y-2">
                {form.penumpang.map((person, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0F172A]">
                        Anggota {index + 1}
                      </span>
                      {form.penumpang.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removePassenger(index)}
                          className="text-xs font-semibold text-[#C8102E] hover:underline"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        required
                        maxLength="120"
                        autoComplete="name"
                        value={person.nama}
                        onChange={(e) => updatePassenger(index, "nama", e.target.value)}
                        placeholder="Nama lengkap"
                        className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-sm outline-none focus:border-[#C8102E]"
                      />
                      <input
                        required
                        maxLength="30"
                        value={person.nrp}
                        onChange={(e) => updatePassenger(index, "nrp", e.target.value)}
                        placeholder="NRP"
                        className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-sm font-mono outline-none focus:border-[#C8102E]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => changeSeats(form.jumlahKursi + 1)}
                disabled={
                  form.jumlahKursi >= 20 ||
                  (selectedBuggy?.slotTersedia != null &&
                    form.jumlahKursi >= Number(selectedBuggy.slotTersedia))
                }
                className="rounded-lg border border-[#C8102E] bg-[#FDF2F4] px-3 py-1.5 text-xs font-semibold text-[#C8102E] hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                + Tambah Anggota
              </button>
            </div>

            <div className="rounded-lg border border-red-200 bg-[#FDF2F4] px-3 py-2 text-center text-xs font-medium text-[#9E0B22]">
              Gratis untuk Civitas Academica ITS • Verifikasi KTM saat naik
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Link
                to="/pemesanan"
                className="rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
              >
                Batal
              </Link>
              <button
                type="submit"
                disabled={
                  submitting ||
                  loading ||
                  !!resourceError ||
                  !availableBuggies.length ||
                  !halte.length
                }
                className="flex-1 rounded-lg bg-[#C8102E] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#9E0B22] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Mengirim..." : "Pesan Buggy Car →"}
              </button>
            </div>
          </form>

          {/* KOLOM KANAN: Live Buggy Car Status */}
          <section className="lg:col-span-6 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm space-y-4">
            <div className="border-b border-[#E2E8F0] pb-3">
              <h2 className="text-base font-bold text-[#0F172A]">Live Buggy Car Status</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                <span className="inline-block h-2 w-2 rounded-full bg-[#15803D]" />
                <span>LIVE STATUS • {availableBuggies.length} Armada Aktif</span>
              </p>
            </div>

            {availableBuggies.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#475569]">
                Tidak ada buggy aktif yang tersedia saat ini.
              </p>
            ) : (
              <div className="space-y-3">
                {availableBuggies.map((b) => {
                  const selected = String(b.id) === form.buggyId;
                  const sisa = b.slotTersedia ?? b.kapasitasMaks ?? 0;
                  const maks = b.kapasitasMaks ?? "-";
                  const isFull = b.slotTersedia != null && Number(b.slotTersedia) <= 0;
                  const kode = b.kodeBuggy || b.kodeUnit || b.namaBuggy || `BUGGY #${b.id}`;

                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setField("buggyId", String(b.id))}
                      className={`w-full rounded-xl border p-4 text-left transition-all flex items-center justify-between gap-4 ${
                        isFull
                          ? "border-[#C8102E] bg-[#FDF2F4]"
                          : "border-[#E2E8F0] bg-white hover:border-[#C8102E]"
                      } ${selected ? "ring-2 ring-[#C8102E]" : ""}`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#C8102E] px-2.5 py-0.5 text-xs font-bold uppercase text-white">
                            {kode}
                          </span>
                          {isFull ? (
                            <span className="rounded-full bg-[#C8102E] px-2.5 py-0.5 text-[11px] font-bold text-white">
                              PENUH ({sisa}/{maks})
                            </span>
                          ) : (
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                              Tersedia
                            </span>
                          )}
                          {selected && (
                            <span className="text-[11px] font-bold text-[#C8102E]">
                              ✓ Dipilih
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-[#0F172A]">
                          {b.namaBuggy || kode}
                        </p>
                        <p className="text-xs text-[#475569]">
                          {isFull
                            ? "Bus penuh • Kapasitas maksimum tercapai"
                            : `${sisa} / ${maks} kursi tersedia`}
                        </p>
                      </div>

                      <div className="shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-center min-w-20">
                        <div
                          className={`text-lg font-extrabold leading-tight ${
                            isFull ? "text-[#C8102E]" : "text-[#0F172A]"
                          }`}
                        >
                          {b.slotTersedia ?? "-"}
                        </div>
                        <div className="text-[11px] font-medium text-[#475569]">
                          {isFull ? "Habis" : "Kursi"}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

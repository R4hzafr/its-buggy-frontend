import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showGuide, setShowGuide] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const res = login(identifier, password);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F8FAFC] text-[#0F172A]">
      {/* Left Hero Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-gradient-to-br from-[#8F0B20] via-[#B50E29] to-[#0F172A] text-white p-12 flex-col justify-between">
        {/* Decorative subtle grid & glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.65) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-24 h-96 w-96 rounded-full bg-rose-400/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3.5">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-base font-black text-[#C8102E] shadow-md">
            ITS
          </span>
          <div>
            <p className="text-lg font-extrabold tracking-tight">BUGGY CAR ITS</p>
            <p className="text-xs font-medium uppercase tracking-widest text-rose-100/85">
              Campus Mobility &amp; Shuttle Service
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Layanan Transportasi Kampus Sukolilo
          </span>
          <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight">
            Reservasi Kursi &amp; Pantau Posisi Buggy Kampus Secara Real-Time.
          </h1>
          <p className="text-sm xl:text-base leading-relaxed text-rose-100/90">
            Sistem terintegrasi untuk civitas akademika Institut Teknologi Sepuluh Nopember.
            Cek ketersediaan kuota kursi antar-halte, pantau pergerakan armada di peta kampus,
            dan nikmati perjalanan kampus yang tertib bebas antrean.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <p className="text-2xl font-extrabold">4 Rute</p>
              <p className="mt-0.5 text-xs text-rose-100/80">Armada Aktif Kampus</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <p className="text-2xl font-extrabold">14 Halte</p>
              <p className="mt-0.5 text-xs text-rose-100/80">Titik Jemput Resmi</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <p className="text-2xl font-extrabold">Live Map</p>
              <p className="mt-0.5 text-xs text-rose-100/80">Pelacakan Bus &amp; Slot</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-rose-100/75">
          <span>Institut Teknologi Sepuluh Nopember • Surabaya</span>
          <span>Operasional Senin–Jumat • 07.00–17.00 WIB</span>
        </div>
      </aside>

      {/* Right Sign-In Form Panel */}
      <main className="lg:col-span-6 xl:col-span-5 flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#C8102E] text-sm font-black text-white shadow-sm">
              ITS
            </span>
            <div>
              <p className="text-base font-extrabold tracking-tight text-[#0F172A]">
                BUGGY CAR <span className="text-[#C8102E]">ITS</span>
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                Campus Shuttle Portal
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7 sm:p-8 shadow-sm space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
                Masuk ke Akun
              </h2>
              <p className="mt-1.5 text-sm text-[#64748B]">
                Gunakan NRP mahasiswa atau ID petugas operasional untuk melanjutkan.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-[#FDF2F4] p-3.5 text-xs font-medium text-[#9E0B22]"
              >
                <svg className="h-4 w-4 shrink-0 mt-0.5 text-[#C8102E]" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="block text-xs font-semibold text-[#334155]">
                  NRP / Username
                </label>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#94A3B8]">
                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 8a3 3 0 100-6 3 3 0 000 6zM3.465 14.493a1.23 1.23 0 00.41 1.412A9.957 9.957 0 0010 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 00-13.074.003z" />
                    </svg>
                  </span>
                  <input
                    id="login-id"
                    type="text"
                    required
                    autoFocus
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Masukkan NRP atau username"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none transition focus:border-[#C8102E] focus:ring-4 focus:ring-red-100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#334155]">
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#94A3B8]">
                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        fillRule="evenodd"
                        d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white pl-10 pr-16 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none transition focus:border-[#C8102E] focus:ring-4 focus:ring-red-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
                  >
                    {showPassword ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#CBD5E1] accent-[#C8102E]"
                  />
                  Ingat sesi di perangkat ini
                </label>
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className="text-xs font-semibold text-[#C8102E] hover:underline"
                >
                  Panduan akun?
                </button>
              </div>

              {showGuide && (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#475569] space-y-1">
                  <p>
                    <strong className="text-[#0F172A]">Mahasiswa:</strong> NRP{" "}
                    <code className="font-mono text-[#0F172A]">5027251001</code> s/d{" "}
                    <code className="font-mono text-[#0F172A]">5027251129</code>
                  </p>
                  <p>
                    <strong className="text-[#0F172A]">Sopir Armada:</strong>{" "}
                    <code className="font-mono text-[#C8102E]">merah</code>,{" "}
                    <code className="font-mono text-[#C8102E]">biru</code>,{" "}
                    <code className="font-mono text-[#C8102E]">hijau</code>,{" "}
                    <code className="font-mono text-[#C8102E]">kuning</code>
                  </p>
                  <p>
                    <strong className="text-[#0F172A]">Kata Sandi Standar:</strong>{" "}
                    <code className="font-mono text-[#0F172A]">12345678</code>
                  </p>
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-[#C8102E] to-[#A60D26] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:from-[#B00E28] hover:to-[#8F0B20] transition-all cursor-pointer"
              >
                Masuk
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-[#64748B]">
            &copy; {new Date().getFullYear()} Departemen Teknologi Informasi • Institut Teknologi Sepuluh Nopember
          </p>
        </div>
      </main>
    </div>
  );
}

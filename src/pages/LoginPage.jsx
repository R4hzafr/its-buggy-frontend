import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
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

  const quickLogin = (id, pass) => {
    setIdentifier(id);
    setPassword(pass);
    setError("");
    const res = login(id, pass);
    if (res.ok) navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] border-t-4 border-t-[#C8102E] bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#C8102E] text-base font-extrabold text-white shadow-sm">
            ITS
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
              BUGGY CAR <span className="text-[#C8102E]">ITS</span>
            </h1>
            <p className="text-xs font-medium uppercase tracking-wider text-[#475569]">
              ITS Campus Shuttle Portal
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-[#0F172A]">Masuk ke Aplikasi</h2>
          <p className="mt-1 text-xs text-[#475569]">
            Pilih POV <strong>Penumpang</strong> (NRP <code className="font-mono font-semibold text-[#0F172A]">5027251001</code> – <code className="font-mono font-semibold text-[#0F172A]">5027251129</code>) atau <strong>Sopir / Operator</strong> (username <code className="font-mono font-semibold text-[#C8102E]">sopir</code>).
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-[#FDF2F4] p-3 text-xs font-medium text-[#9E0B22]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-[#0F172A]">
            Username Sopir / NRP Penumpang
            <input
              type="text"
              required
              autoFocus
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Contoh: 5027251048 atau sopir"
              className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#C8102E] focus:ring-2 focus:ring-red-100"
            />
          </label>

          <label className="block text-xs font-semibold text-[#0F172A]">
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password (12345678)"
              className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#C8102E] focus:ring-2 focus:ring-red-100"
            />
          </label>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#9E0B22] transition-colors"
          >
            Masuk
          </button>
        </form>

        <div className="border-t border-[#E2E8F0] pt-4 space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
            Akses Cepat Demo (1 Klik Pindah POV)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => quickLogin("5027251048", "12345678")}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-left hover:border-[#C8102E] hover:bg-[#FDF2F4] transition-colors"
            >
              <span className="block text-xs font-bold text-[#0F172A]">POV Penumpang</span>
              <span className="block font-mono text-[11px] text-[#475569]">5027251048 / 12345678</span>
            </button>
            <button
              type="button"
              onClick={() => quickLogin("sopir", "12345678")}
              className="rounded-lg border border-red-200 bg-[#FDF2F4] px-3 py-2 text-left hover:border-[#C8102E] hover:bg-red-100/60 transition-colors"
            >
              <span className="block text-xs font-bold text-[#C8102E]">POV Sopir</span>
              <span className="block font-mono text-[11px] text-[#9E0B22]">sopir / 12345678</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function Navbar() {
  const { user, isSopir, logout } = useAuth();
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    isActive
      ? "border-b-2 border-[#C8102E] px-1.5 py-4 text-sm font-bold text-[#C8102E] whitespace-nowrap"
      : "border-b-2 border-transparent px-1.5 py-4 text-sm font-medium text-[#475569] hover:text-[#0F172A] whitespace-nowrap transition-colors";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4">
        <NavLink to="/" className="flex items-center gap-2.5 py-2.5 shrink-0">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#C8102E] to-[#9E0B22] text-sm font-extrabold text-white shadow-sm">
            ITS
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-extrabold tracking-tight text-[#0F172A]">
              BUGGY CAR <span className="text-[#C8102E]">ITS</span>
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              ITS Campus Shuttle
            </span>
          </div>
        </NavLink>

        <nav className="flex items-center gap-5 overflow-x-auto">
          <NavLink to="/" end className={linkClass}>
            Dashboard &amp; Peta
          </NavLink>
          {!isSopir && (
            <NavLink to="/pemesanan/tambah" className={linkClass}>
              Pesan Shuttle
            </NavLink>
          )}
          <NavLink to="/pemesanan" end className={linkClass}>
            Pemesanan
          </NavLink>
          {isSopir && (
            <>
              <NavLink to="/buggy" className={linkClass}>
                Armada Buggy
              </NavLink>
              <NavLink to="/halte" className={linkClass}>
                Master Halte
              </NavLink>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isSopir
                ? "bg-[#FDF2F4] text-[#C8102E] border border-red-200"
                : "bg-slate-100 text-[#0F172A] border border-slate-200"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSopir ? "bg-[#C8102E]" : "bg-emerald-600"
              }`}
            />
            {user?.label || (isSopir ? "Sopir" : `NRP ${user?.nrp || user?.username}`)}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:border-[#C8102E] hover:bg-[#FDF2F4] hover:text-[#C8102E] transition-colors cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}

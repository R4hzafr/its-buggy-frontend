import { NavLink } from "react-router-dom";

export default function Navbar() {
  const linkClass = ({ isActive }) =>
    isActive
      ? "border-b-2 border-[#C8102E] px-1 py-4 text-sm font-semibold text-[#C8102E] whitespace-nowrap"
      : "border-b-2 border-transparent px-1 py-4 text-sm font-medium text-[#475569] hover:text-[#0F172A] whitespace-nowrap transition-colors";

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4">
        <NavLink to="/" className="flex items-center gap-2.5 py-2.5 shrink-0">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#C8102E] text-sm font-extrabold text-white shadow-sm">
            ITS
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-extrabold tracking-tight text-[#0F172A]">
              BUGGY CAR <span className="text-[#C8102E]">ITS</span>
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-wider text-[#475569]">
              ITS Campus Shuttle
            </span>
          </div>
        </NavLink>

        <nav className="flex items-center gap-5 overflow-x-auto">
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/pemesanan/tambah" className={linkClass}>
            Pesan Shuttle
          </NavLink>
          <NavLink to="/pemesanan" end className={linkClass}>
            Pemesanan
          </NavLink>
          <NavLink to="/buggy" className={linkClass}>
            Buggy
          </NavLink>
          <NavLink to="/halte" className={linkClass}>
            Halte
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

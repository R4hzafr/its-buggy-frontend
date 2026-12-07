import { NavLink } from 'react-router-dom';

// TODO (Orang 4 - Issue #11): Lengkapi tampilan Navbar
export default function Navbar() {
  const linkClass = ({ isActive }) =>
    isActive
      ? 'px-3 py-1.5 rounded bg-blue-900 text-white text-sm font-medium'
      : 'px-3 py-1.5 rounded text-slate-700 hover:bg-slate-200 text-sm font-medium';

  return (
    <nav className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <span className="font-bold text-blue-950">ITS Buggy Shuttle</span>
        <div className="flex items-center gap-2">
          <NavLink to="/" className={linkClass}>Dashboard</NavLink>
          <NavLink to="/pemesanan" className={linkClass}>Pemesanan</NavLink>
          <NavLink to="/buggy" className={linkClass}>Buggy</NavLink>
          <NavLink to="/halte" className={linkClass}>Halte</NavLink>
        </div>
      </div>
    </nav>
  );
}

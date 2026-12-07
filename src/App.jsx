import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import DashboardPage from './pages/DashboardPage';
import DaftarPemesananPage from './pages/DaftarPemesananPage';
import FormPemesananPage from './pages/FormPemesananPage';
import DetailPemesananPage from './pages/DetailPemesananPage';
import KelolaBuggyPage from './pages/KelolaBuggyPage';
import KelolaHaltePage from './pages/KelolaHaltePage';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/pemesanan" element={<DaftarPemesananPage />} />
          <Route path="/pemesanan/tambah" element={<FormPemesananPage />} />
          <Route path="/pemesanan/:id" element={<DetailPemesananPage />} />
          <Route path="/buggy" element={<KelolaBuggyPage />} />
          <Route path="/halte" element={<KelolaHaltePage />} />
        </Routes>
      </main>
    </div>
  );
}

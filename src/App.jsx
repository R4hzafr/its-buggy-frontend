import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/auth";
import Navbar from "./components/Navbar";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import DaftarPemesananPage from "./pages/DaftarPemesananPage";
import FormPemesananPage from "./pages/FormPemesananPage";
import DetailPemesananPage from "./pages/DetailPemesananPage";
import KelolaBuggyPage from "./pages/KelolaBuggyPage";
import KelolaHaltePage from "./pages/KelolaHaltePage";

function AppRoutes() {
  const { user, isSopir } = useAuth();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/pemesanan" element={<DaftarPemesananPage />} />
          <Route path="/pemesanan/tambah" element={<FormPemesananPage />} />
          <Route path="/pemesanan/:id" element={<DetailPemesananPage />} />
          <Route
            path="/buggy"
            element={isSopir ? <KelolaBuggyPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/halte"
            element={isSopir ? <KelolaHaltePage /> : <Navigate to="/" replace />}
          />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="border-t border-[#E2E8F0] bg-white py-4 text-center text-xs text-[#475569]">
        ITS Campus Shuttle Service • Buggy Car ITS • Departemen Teknologi Informasi
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

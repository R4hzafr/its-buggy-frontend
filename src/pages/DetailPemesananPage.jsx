import { useParams } from 'react-router-dom';

// TODO (Orang 1 - Issue #3): Detail Pemesanan & Tombol Aksi Status (Setujui / Tolak / Selesai)
export default function DetailPemesananPage() {
  const { id } = useParams();
  return <h1 className="text-xl font-bold">Detail Pemesanan #{id} (Orang 1)</h1>;
}

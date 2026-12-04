import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../supabase';
import PesertaHeader from '../components/PesertaHeader';
import { useDialog } from '../components/useDialog';

export default function PersiapanUjian() {
  const navigate = useNavigate();
  const { showAlert } = useDialog();
  const [user] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    return storedUser ? JSON.parse(storedUser) : null;
  });
  const [sesiAktif] = useState(() => {
    const storedSesi = localStorage.getItem('sesi_ujian_aktif');
    return storedSesi ? JSON.parse(storedSesi) : null;
  });
  const [jumlahSoal, setJumlahSoal] = useState(0);
  const [tokenInput, setTokenInput] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }

    if (!sesiAktif) {
      navigate('/peserta/dashboard');
      return;
    }

    const fetchJumlahSoal = async () => {
      const { count } = await supabase
        .from('soal')
        .select('*', { count: 'exact', head: true })
        .eq('paket_id', sesiAktif.paket_id);

      if (count !== null) setJumlahSoal(count);
      setLoading(false);
    };

    fetchJumlahSoal();
  }, [navigate, user, sesiAktif]);

  const handleMulaiUjian = async (e) => {
    e.preventDefault();
    if (!sesiAktif) return;

    // Validasi token ujian dengan kode token sesi di database
    if (tokenInput.toUpperCase().trim() === sesiAktif.kode_token.toUpperCase().trim()) {
      // Picu fullscreen langsung dari klik pengguna (agar diizinkan browser HP)
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      if (window.screen?.orientation?.lock) {
        window.screen.orientation.lock('portrait').catch(() => {});
      }

      // Update status_aktivitas peserta menjadi 'proses' saat menekan tombol Mulai
      const storedUser = localStorage.getItem('user_cbt');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        if (parsedUser.id) {
          await supabase
            .from('users')
            .update({ status_aktivitas: 'proses' })
            .eq('id', parsedUser.id);
        }
      }

      // Berpindah ke halaman lembar ujian
      navigate('/peserta/ujian');
    } else {
      showAlert({
        type: 'error',
        title: 'Token Tidak Valid',
        message: 'Kode Token Ujian salah! Silakan minta token yang valid dari pengawas/admin.',
      });
    }
  };

  const handleLogout = async () => {
    if (user.id) {
      await supabase
        .from('users')
        .update({ status_aktivitas: 'offline' })
        .eq('id', user.id);
    }
    localStorage.removeItem('user_cbt');
    localStorage.removeItem('sesi_ujian_aktif');
    navigate('/');
  };

  if (!user || !sesiAktif) return null;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <PesertaHeader
        user={user}
        activeMenu="dashboard"
        onLogout={handleLogout}
      />

      <main className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6 animate-fade-up">
        <div>
          <Link to="/peserta/dashboard" className="text-xs text-[#5E35B1] font-semibold hover:underline inline-flex items-center space-x-1 mb-2">
            <ChevronLeft className="w-4 h-4" strokeWidth={2} />
            <span>Kembali ke Dashboard</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {sesiAktif ? `${sesiAktif.paket_soal?.nama_paket || 'Paket Ujian'} - Persiapan Ujian` : 'Persiapan Ujian'}
          </h1>
        </div>

        {loading ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400 text-xs">Memuat data persiapan...</div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500 font-medium">Durasi Ujian</p>
                <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{sesiAktif?.durasi_menit || 60} Menit</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">Jumlah Soal</p>
                <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{jumlahSoal} Soal (PG & Uraian)</p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Tata Tertib Ujian:</h3>
              <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1.5 leading-relaxed">
                <li>Kerjakan soal secara mandiri tanpa bantuan pihak lain.</li>
                <li>Dilarang membuka tab browser baru selama ujian berlangsung.</li>
                <li>Dilarang keluar dari mode layar penuh (<em>fullscreen</em>). Pelanggaran dicatat sistem.</li>
                <li>Pelanggaran dicatat sistem secara otomatis. Batas maksimum pelanggaran adalah 3 kali; peserta otomatis keluar/selesai dari sesi ujian.</li>
                <li>Pastikan koneksi internet stabil sebelum menekan tombol mulai.</li>
              </ol>
            </div>

            <form onSubmit={handleMulaiUjian} className="pt-4 border-t border-slate-200 space-y-3">
              <label className="block text-xs font-bold text-slate-700">Masukkan Kode Token Ujian (Dari Pengawas/Admin)</label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input 
                  type="text" 
                  required
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                  placeholder="CONTOH: A7XVC" 
                  className="flex-1 p-3 border border-slate-200 rounded-xl text-base sm:text-sm font-mono font-bold tracking-widest uppercase outline-none focus:ring-2 focus:ring-[#5E35B1]"
                />
                <button 
                  type="submit" 
                  className="min-h-[48px] bg-[#5E35B1] hover:bg-[#4527A0] text-white px-8 py-3 rounded-xl text-xs font-semibold transition inline-flex items-center justify-center space-x-1.5"
                >
                  <span>Mulai</span>
                  <ChevronRight className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  FileText,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { supabase } from '../supabase';
import PesertaHeader from '../components/PesertaHeader';
import Modal from '../components/Modal';
import { useDialog } from '../components/useDialog';

export default function DashboardPeserta() {
  const navigate = useNavigate();
  const { showAlert } = useDialog();
  const [user] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    return storedUser ? JSON.parse(storedUser) : null;
  });
  const [sesiList, setSesiList] = useState([]);
  const [completedKeys, setCompletedKeys] = useState(new Set());
  const [loading, setLoading] = useState(true);

  // State Modal Ganti Password
  const [modalPasswordOpen, setModalPasswordOpen] = useState(false);
  const [passwordBaru, setPasswordBaru] = useState('');
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (!user?.id) {
      navigate('/');
      return;
    }

    const fetchSesiAktif = async () => {
      const [{ data, error }, { data: hasilData }] = await Promise.all([
        supabase
          .from('sesi_ujian')
          .select('*, paket_soal(id, nama_paket, penjelasan, link_video)'),
        supabase
          .from('hasil_ujian')
          .select('paket_id, sesi_id')
          .eq('user_id', user.id)
      ]);

      if (hasilData) {
        const done = new Set();
        hasilData.forEach((h) => {
          if (h.sesi_id) done.add(`sesi:${h.sesi_id}`);
          else if (h.paket_id) done.add(`paket:${h.paket_id}`);
        });
        setCompletedKeys(done);
      }

      if (!error && data) {
        const sekarang = new Date();

        // Filter Sesi: Hanya tampilkan sesi yang SEDANG AKTIF
        // (Waktu sekarang sudah melewati jadwal_mulai DAN belum melewati jadwal_selesai)
        const sesiValid = data.filter((sesi) => {
          const mulai = sesi.jadwal_mulai ? new Date(sesi.jadwal_mulai) : null;
          const selesai = sesi.jadwal_selesai ? new Date(sesi.jadwal_selesai) : null;

          // Jika ada jadwal mulai dan belum saatnya dibuka -> Sembunyikan
          if (mulai && sekarang < mulai) return false;

          // Jika ada jadwal selesai dan sudah lewat waktunya -> Sembunyikan/Hilangkan
          if (selesai && sekarang > selesai) return false;

          return true;
        });

        setSesiList(sesiValid);
      }
      setLoading(false);
    };

    fetchSesiAktif();
  }, [navigate, user?.id]);

  const handleGantiPassword = async (e) => {
    e.preventDefault();

    if (!passwordBaru || !konfirmasiPassword) {
      showAlert({ type: 'warning', message: 'Semua kolom password wajib diisi!' });
      return;
    }

    if (passwordBaru !== konfirmasiPassword) {
      showAlert({ type: 'warning', message: 'Konfirmasi password baru tidak cocok!' });
      return;
    }

    // Update password ke database tabel users
    const { error } = await supabase
      .from('users')
      .update({ password: passwordBaru })
      .eq('id', user.id);

    if (error) {
      showAlert({ type: 'error', message: 'Gagal mengganti password: ' + error.message });
    } else {
      showAlert({ type: 'success', message: 'Password berhasil diubah! Silakan gunakan password baru untuk login selanjutnya.' });
      setModalPasswordOpen(false);
      setPasswordBaru('');
      setKonfirmasiPassword('');
    }
  };

  const displayUser = user || { id: '', nama_lengkap: 'Peserta Ujian', nim_username: '' };

  const handleLogout = async () => {
    if (displayUser.id) {
      await supabase
        .from('users')
        .update({ status_aktivitas: 'offline' })
        .eq('id', displayUser.id);
    }
    localStorage.removeItem('user_cbt');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <PesertaHeader
        user={displayUser}
        activeMenu="dashboard"
        onOpenPasswordModal={() => setModalPasswordOpen(true)}
        onLogout={handleLogout}
      />

      {/* Konten Dashboard */}
      <main className="p-4 sm:p-8 max-w-5xl mx-auto animate-fade-up">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Halo, {displayUser.nama_lengkap}</h1>
          <p className="text-xs text-slate-600 mt-1">Daftar sesi ujian aktif yang dibuka oleh pengawas/admin</p>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 text-center py-10">Memuat sesi ujian...</p>
        ) : sesiList.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl text-center border border-slate-200 space-y-2">
            <p className="text-sm font-semibold text-slate-700">Belum ada sesi ujian yang dibuka oleh Admin.</p>
            <p className="text-xs text-slate-400">Silakan tunggu hingga admin membuat sesi ujian.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sesiList.map((sesi, i) => {
              const sudahSelesai = completedKeys.has(`sesi:${sesi.id}`) || completedKeys.has(`paket:${sesi.paket_id}`);
              const terkunci = sudahSelesai && !sesi.boleh_ulang;
              return (
                <div key={sesi.id} className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                  <div className="flex items-start sm:items-center space-x-4 sm:space-x-5">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#EDE7F6] text-[#5E35B1] rounded-2xl flex items-center justify-center font-bold text-lg shrink-0">
                      {String.fromCharCode(65 + i)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold bg-[#EDE7F6] text-[#5E35B1] px-2 py-0.5 rounded uppercase">
                          {sesi.nama_sesi}
                        </span>
                        {sesi.boleh_ulang && (
                          <span className="text-[10px] font-bold bg-[#ECFDF5] text-[#059669] px-2 py-0.5 rounded">
                            Boleh Diulang
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-slate-900 text-base mt-1">
                        {sesi.paket_soal?.nama_paket || 'Paket Ujian'}
                      </h3>
                      <p className="text-xs text-slate-500 mb-2">
                        {sesi.paket_soal?.penjelasan || 'Ujian berbasis analisis video penelitian'}
                      </p>
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 font-medium">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#5E35B1]" strokeWidth={1.75} />
                          <span>Durasi: {sesi.durasi_menit || 60} Menit</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#5E35B1]" strokeWidth={1.75} />
                          <span>Sistem: PG & Uraian</span>
                        </span>
                        {sesi.jadwal_selesai && (
                          <span className="inline-flex items-center gap-1 text-[#D97706] tabular-nums">
                            <span>Ditutup: {new Date(sesi.jadwal_selesai).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {terkunci ? (
                    <span className="w-full sm:w-auto justify-center bg-[#ECFDF5] text-[#059669] px-5 py-2.5 rounded-xl text-xs font-bold border border-emerald-200 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                      <span>Sudah Dikerjakan</span>
                    </span>
                  ) : (
                    <button 
                      onClick={() => {
                        localStorage.setItem('sesi_ujian_aktif', JSON.stringify(sesi));
                        navigate('/peserta/persiapan');
                      }} 
                      className="w-full sm:w-auto min-h-[44px] justify-center bg-[#5E35B1] hover:bg-[#4527A0] text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition inline-flex items-center space-x-1.5"
                    >
                      <span>{sudahSelesai ? 'Kerjakan Lagi' : 'Mulai'}</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={2} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Ganti Password Peserta */}
      <Modal
        isOpen={modalPasswordOpen}
        onClose={() => setModalPasswordOpen(false)}
        title="Ganti Password Akun"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button 
              type="button"
              onClick={() => setModalPasswordOpen(false)}
              className="min-h-[48px] py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-sm font-semibold transition"
            >
              Batal
            </button>
            <button 
              type="submit"
              form="form-ganti-password"
              className="min-h-[48px] py-2.5 bg-[#5E35B1] hover:bg-[#4527A0] text-white rounded-xl text-sm font-semibold transition"
            >
              Simpan
            </button>
          </div>
        }
      >
        <form id="form-ganti-password" onSubmit={handleGantiPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Password Baru</label>
            <input 
              type={showPass ? "text" : "password"}
              required
              value={passwordBaru}
              onChange={(e) => setPasswordBaru(e.target.value)}
              placeholder="Masukkan password baru"
              className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Konfirmasi Password Baru</label>
            <input 
              type={showPass ? "text" : "password"}
              required
              value={konfirmasiPassword}
              onChange={(e) => setKonfirmasiPassword(e.target.value)}
              placeholder="Ulangi password baru"
              className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
          </div>

          <div className="flex items-center space-x-2.5 pt-1">
            <input 
              type="checkbox" 
              id="showPassToggle" 
              checked={showPass} 
              onChange={() => setShowPass(!showPass)}
              className="w-4 h-4 rounded"
            />
            <label htmlFor="showPassToggle" className="text-xs font-medium text-slate-700 cursor-pointer">Tampilkan password</label>
          </div>
        </form>
      </Modal>
    </div>
  );
}
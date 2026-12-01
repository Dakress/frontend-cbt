import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, PlayCircle, Clock } from 'lucide-react';
import { supabase } from '../supabase';
import AdminLayout from '../components/AdminLayout';
import { useDialog } from '../components/useDialog';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { showAlert } = useDialog();
  const [totalMahasiswa, setTotalMahasiswa] = useState(0);
  const [sesiAktifCount, setSesiAktifCount] = useState(0);
  const [menungguPenilaian, setMenungguPenilaian] = useState(0);
  const [adminName] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    if (!storedUser) return 'Admin';
    return JSON.parse(storedUser).nama_lengkap || 'Admin';
  });
  const [aktivitasTerbaru, setAktivitasTerbaru] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Ambil data user dari localStorage
    const storedUser = localStorage.getItem('user_cbt');
    if (!storedUser) {
      navigate('/'); 
      return;
    }

    const parsed = JSON.parse(storedUser);
    
    // SATPAM: Cek apakah role-nya benar-benar admin
    if (parsed.role !== 'admin') {
      showAlert({ type: 'error', title: 'Akses Ditolak', message: 'Anda terdeteksi sebagai Peserta.' });
      navigate('/peserta/dashboard'); 
      return;
    }

    const fetchAdminData = async () => {
      // 1. Hitung total mahasiswa
      const { count: countSiswa } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'peserta');
      if (countSiswa !== null) setTotalMahasiswa(countSiswa);

      // 2. Hitung sesi ujian aktif berdasarkan jadwal
      const { data: dataSesi } = await supabase
        .from('sesi_ujian')
        .select('id, jadwal_mulai, jadwal_selesai');

      if (dataSesi) {
        const sekarang = new Date();
        const aktif = dataSesi.filter((sesi) => {
          const mulai = sesi.jadwal_mulai ? new Date(sesi.jadwal_mulai) : null;
          const selesai = sesi.jadwal_selesai ? new Date(sesi.jadwal_selesai) : null;
          if (mulai && sekarang < mulai) return false;
          if (selesai && sekarang > selesai) return false;
          return true;
        });
        setSesiAktifCount(aktif.length);
      }

      // 3. Hitung Ujian Menunggu Penilaian
      const { data: dataMenunggu } = await supabase
        .from('hasil_ujian')
        .select('status');
      
      if (dataMenunggu) {
        const belumDikoreksi = dataMenunggu.filter(
          item => item.status !== 'Dinilai'
        ).length;
        setMenungguPenilaian(belumDikoreksi);
      }

      // 3. Aktivitas Terbaru
      const { data: hasilData, error } = await supabase
        .from('hasil_ujian')
        .select('id, waktu_selesai, users(nama_lengkap, nim_username), paket_soal(nama_paket)')
        .order('waktu_selesai', { ascending: false })
        .limit(5);

      if (!error && hasilData) {
        setAktivitasTerbaru(hasilData);
      }
      setLoading(false);
    };

    fetchAdminData();
  }, [navigate, showAlert]); 

  const handleLogout = () => {
    localStorage.removeItem('user_cbt');
    navigate('/');
  };

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle="Ringkasan data peserta dan aktivitas ujian terbaru"
      adminName={adminName}
      activeMenu="dashboard"
      onLogout={handleLogout}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl border border-slate-200 text-center">
          <div className="w-10 h-10 rounded-lg bg-[#EDE7F6] text-[#5E35B1] mb-3 mx-auto flex items-center justify-center">
            <Users className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <h3 className="text-slate-600 text-sm font-medium">Total Mahasiswa</h3>
          <p className="text-3xl font-bold text-slate-900 mt-1 tabular-nums">{totalMahasiswa}</p>
          <span className="text-xs text-slate-400">Tercatat di Database Supabase</span>
        </div>

        <Link to="/admin/sesi-ujian" className="bg-white p-6 rounded-xl border border-slate-200 hover:border-[#5E35B1] transition text-center block">
          <div className="w-10 h-10 rounded-lg bg-[#EDE7F6] text-[#5E35B1] mb-3 mx-auto flex items-center justify-center">
            <PlayCircle className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <h3 className="text-slate-600 text-sm font-medium">Sesi Ujian Aktif</h3>
          <p className="text-3xl font-bold text-slate-900 mt-1 tabular-nums">{sesiAktifCount}</p>
          <span className="text-xs text-[#059669] font-semibold">Kelola Sesi & Token</span>
        </Link>

        <Link to="/admin/penilaian" className="bg-white p-6 rounded-xl border border-slate-200 hover:border-[#5E35B1] transition text-center block">
          <div className="w-10 h-10 rounded-lg bg-[#FFFBEB] text-[#D97706] mb-3 mx-auto flex items-center justify-center">
            <Clock className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <h3 className="text-slate-600 text-sm font-medium">Menunggu Penilaian</h3>
          <p className="text-3xl font-bold text-slate-900 mt-1 tabular-nums">{menungguPenilaian}</p>
          <span className="text-xs text-[#D97706] font-semibold">Buka Lembar Koreksi</span>
        </Link>
      </div>

      <div className="bg-white p-6 rounded-xl border border-slate-200">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Aktivitas Terbaru Peserta</h2>
        
        {loading ? (
          <p className="text-xs text-slate-400">Memuat aktivitas...</p>
        ) : aktivitasTerbaru.length === 0 ? (
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-center">
            <p className="text-xs text-slate-500">Belum ada aktivitas peserta yang menyelesaikan ujian.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {aktivitasTerbaru.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-start sm:items-center space-x-3">
                  <div className="w-2.5 h-2.5 mt-1 sm:mt-0 bg-[#5E35B1] rounded-full shrink-0"></div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    <span className="font-bold text-slate-900">{item.users?.nama_lengkap || 'Peserta Ujian'}</span> (NIM: {item.users?.nim_username || '-'}) telah menyelesaikan ujian <span className="font-semibold text-[#5E35B1]">{item.paket_soal?.nama_paket || 'Paket Ujian'}</span>.
                  </p>
                </div>
                <span className="text-xs text-slate-400 tabular-nums shrink-0">
                  {item.waktu_selesai ? new Date(item.waktu_selesai).toLocaleString('id-ID') : '-'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
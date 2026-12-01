import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, LogOut, Search, Copy, Check, KeyRound } from 'lucide-react';
import { supabase } from '../supabase';
import { useDialog } from '../components/useDialog';

export default function PengawasDashboard() {
  const navigate = useNavigate();
  const { showAlert } = useDialog();
  const [pengawasName] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    if (!storedUser) return 'Pengawas';
    return JSON.parse(storedUser).nama_lengkap || 'Pengawas';
  });
  const [daftarPeserta, setDaftarPeserta] = useState([]);
  const [sesiAktifList, setSesiAktifList] = useState([]);
  const [copiedTokenId, setCopiedTokenId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchPesertaMonitoring = useCallback(async () => {
    const [{ data, error }, { data: sesiData }] = await Promise.all([
      supabase
        .from('users')
        .select('*')
        .eq('role', 'peserta')
        .order('nama_lengkap', { ascending: true }),
      supabase
        .from('sesi_ujian')
        .select('id, nama_sesi, kode_token, jadwal_mulai, jadwal_selesai, paket_soal(nama_paket)')
    ]);

    if (!error && data) {
      setDaftarPeserta(data);
    }
    if (sesiData) {
      const sekarang = new Date();
      const aktif = sesiData.filter((s) => {
        const mulai = s.jadwal_mulai ? new Date(s.jadwal_mulai) : null;
        const selesai = s.jadwal_selesai ? new Date(s.jadwal_selesai) : null;
        if (mulai && sekarang < mulai) return false;
        if (selesai && sekarang > selesai) return false;
        return true;
      });
      setSesiAktifList(aktif);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem('user_cbt');
    if (!storedUser) {
      navigate('/');
      return;
    }

    const parsed = JSON.parse(storedUser);
    if (parsed.role !== 'pengawas' && parsed.role !== 'admin') {
      showAlert({ type: 'error', title: 'Akses Ditolak', message: 'Halaman ini khusus untuk Pengawas Ujian.' });
      navigate('/peserta/dashboard');
      return;
    }

    const init = async () => {
      await fetchPesertaMonitoring();
    };
    init();

    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        () => {
          fetchPesertaMonitoring();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [navigate, fetchPesertaMonitoring, showAlert]);

  const handleLogout = () => {
    localStorage.removeItem('user_cbt');
    navigate('/');
  };

  // Statistik Realtime
  const totalPeserta = daftarPeserta.length;
  const countOffline = daftarPeserta.filter(p => !p.status_aktivitas || p.status_aktivitas === 'offline').length;
  const countOnline = daftarPeserta.filter(p => p.status_aktivitas === 'online').length;
  const countProses = daftarPeserta.filter(p => p.status_aktivitas === 'proses').length;
  const countSelesai = daftarPeserta.filter(p => p.status_aktivitas === 'selesai').length;

  const handleCopyToken = (id, token) => {
    navigator.clipboard.writeText(token).catch(() => {});
    setCopiedTokenId(id);
    setTimeout(() => setCopiedTokenId(null), 2000);
  };

  const toggleStatusFilter = (status) => {
    setFilterStatus((prev) => (prev === status ? 'Semua' : status));
  };

  const filteredPeserta = daftarPeserta.filter((p) => {
    const matchSearch =
      p.nama_lengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.nim_username.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchSearch) return false;
    if (filterStatus === 'Semua') return true;
    const statusPeserta = p.status_aktivitas || 'offline';
    return statusPeserta === filterStatus;
  });

  const renderBadgeStatus = (status) => {
    switch (status) {
      case 'online':
        return (
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            <span>Online (Standby)</span>
          </span>
        );
      case 'proses':
        return (
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping"></span>
            <span>Sedang Ujian</span>
          </span>
        );
      case 'selesai':
        return (
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
            <span>Selesai Ujian</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500 border border-gray-200">
            <span className="w-2 h-2 rounded-full bg-gray-400"></span>
            <span>Offline</span>
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Header Top Bar */}
      <header className="sticky top-0 z-30 bg-[#5E35B1] text-white px-4 sm:px-8 py-3 flex justify-between items-center gap-2 border-b border-white/10">
        <div className="flex items-center space-x-2 min-w-0">
          <GraduationCap className="h-6 w-6 sm:h-7 sm:w-7 text-white shrink-0" strokeWidth={1.75} />
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold tracking-wider text-base sm:text-lg text-white">ELCRIT</span>
            <span className="hidden xs:inline-block sm:inline-block text-[10px] bg-white/15 text-purple-100 px-2 py-0.5 rounded font-mono truncate">PENGAWAS</span>
          </div>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
          <div className="hidden sm:flex items-center space-x-2.5 bg-white/10 px-3.5 py-1.5 rounded-full border border-white/10">
            <div className="w-7 h-7 rounded-full bg-white text-[#5E35B1] flex items-center justify-center font-bold text-xs">
              {pengawasName ? pengawasName.substring(0, 2).toUpperCase() : 'PW'}
            </div>
            <div>
              <p className="text-xs font-bold text-white leading-tight">{pengawasName}</p>
              <p className="text-[10px] text-purple-200">Pengawas Ruangan</p>
            </div>
          </div>

          <button 
            onClick={handleLogout}
            className="min-h-[40px] bg-white/10 hover:bg-white/20 active:scale-[0.98] text-white px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border border-white/10 inline-flex items-center space-x-1.5"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      {/* Main Content Dashboard */}
      <main className="p-4 sm:p-8 max-w-7xl mx-auto w-full flex-1 space-y-5 sm:space-y-6 animate-fade-up">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Panel Monitoring Ruangan Ujian</h1>
          <p className="text-xs text-slate-600 mt-1">Pantau status presensi dan pengerjaan ujian peserta secara terpusat dan realtime</p>
        </div>

        {/* Banner Token Sesi Aktif */}
        {sesiAktifList.length > 0 && (
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#5E35B1]" strokeWidth={1.75} />
              <span>Token Sesi Ujian Aktif (Bagikan ke Peserta)</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sesiAktifList.map((sesi) => (
                <div key={sesi.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{sesi.nama_sesi}</p>
                    <p className="text-[11px] text-slate-500 truncate">{sesi.paket_soal?.nama_paket || 'Paket Ujian'}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-sm text-[#5E35B1] bg-[#EDE7F6] px-2.5 py-1 rounded-lg tracking-wider">
                      {sesi.kode_token}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyToken(sesi.id, sesi.kode_token)}
                      aria-label={`Salin token ${sesi.nama_sesi}`}
                      className="min-w-[36px] min-h-[36px] bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg flex items-center justify-center transition"
                    >
                      {copiedTokenId === sesi.id ? (
                        <Check className="w-4 h-4 text-[#059669]" strokeWidth={2} />
                      ) : (
                        <Copy className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Card Statistik Realtime (Sekaligus Filter) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => toggleStatusFilter('offline')}
            className={`text-left bg-white p-5 rounded-2xl border transition flex items-center justify-between ${filterStatus === 'offline' ? 'border-[#5E35B1] ring-2 ring-purple-200' : 'border-slate-200 hover:border-slate-300'}`}
          >
            <div>
              <p className="text-xs text-slate-500 font-semibold uppercase flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                <span>Offline</span>
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{countOffline}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs tabular-nums">
              {totalPeserta > 0 ? Math.round((countOffline / totalPeserta) * 100) : 0}%
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleStatusFilter('online')}
            className={`text-left bg-white p-5 rounded-2xl border transition flex items-center justify-between ${filterStatus === 'online' ? 'border-[#5E35B1] ring-2 ring-purple-200' : 'border-slate-200 hover:border-slate-300'}`}
          >
            <div>
              <p className="text-xs text-[#D97706] font-semibold uppercase flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#D97706]"></span>
                <span>Standby (Online)</span>
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{countOnline}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#FFFBEB] text-[#D97706] flex items-center justify-center font-bold text-xs tabular-nums">
              {totalPeserta > 0 ? Math.round((countOnline / totalPeserta) * 100) : 0}%
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleStatusFilter('proses')}
            className={`text-left bg-white p-5 rounded-2xl border transition flex items-center justify-between ${filterStatus === 'proses' ? 'border-[#5E35B1] ring-2 ring-purple-200' : 'border-slate-200 hover:border-slate-300'}`}
          >
            <div>
              <p className="text-xs text-blue-600 font-semibold uppercase flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                <span>Sedang Ujian</span>
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{countProses}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs tabular-nums">
              {totalPeserta > 0 ? Math.round((countProses / totalPeserta) * 100) : 0}%
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleStatusFilter('selesai')}
            className={`text-left bg-white p-5 rounded-2xl border transition flex items-center justify-between ${filterStatus === 'selesai' ? 'border-[#5E35B1] ring-2 ring-purple-200' : 'border-slate-200 hover:border-slate-300'}`}
          >
            <div>
              <p className="text-xs text-[#059669] font-semibold uppercase flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#059669]"></span>
                <span>Selesai Ujian</span>
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{countSelesai}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center font-bold text-xs tabular-nums">
              {totalPeserta > 0 ? Math.round((countSelesai / totalPeserta) * 100) : 0}%
            </div>
          </button>
        </div>

        {/* Tabel Peserta */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Daftar Peserta Ruangan ({filteredPeserta.length})
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau ID peserta..."
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-base sm:text-xs outline-none focus:ring-2 focus:ring-[#5E35B1]"
              />
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="sm:hidden space-y-2.5">
            {loading ? (
              <p className="text-center py-6 text-xs text-slate-400">Memuat data monitoring...</p>
            ) : filteredPeserta.length === 0 ? (
              <p className="text-center py-6 text-xs text-slate-400">Belum ada data peserta terdaftar.</p>
            ) : (
              filteredPeserta.map((peserta) => (
                <div key={peserta.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{peserta.nama_lengkap}</p>
                    <p className="text-[11px] font-mono text-[#5E35B1] font-semibold mt-0.5">{peserta.nim_username}</p>
                  </div>
                  <div className="shrink-0">{renderBadgeStatus(peserta.status_aktivitas)}</div>
                </div>
              ))
            )}
          </div>

          {/* Desktop / Tablet Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="p-3 font-semibold">No</th>
                  <th className="p-3 font-semibold">Nama Lengkap Peserta</th>
                  <th className="p-3 font-semibold">ID / NIM Peserta</th>
                  <th className="p-3 font-semibold text-center">Status Realtime</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-slate-400">Memuat data monitoring...</td>
                  </tr>
                ) : filteredPeserta.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-slate-400">Belum ada data peserta terdaftar.</td>
                  </tr>
                ) : (
                  filteredPeserta.map((peserta, idx) => (
                    <tr key={peserta.id} className="hover:bg-[#EDE7F6]/40 transition">
                      <td className="p-3 font-medium text-slate-400 tabular-nums">{idx + 1}</td>
                      <td className="p-3 font-bold text-slate-900">{peserta.nama_lengkap}</td>
                      <td className="p-3 font-mono text-[#5E35B1] font-semibold">{peserta.nim_username}</td>
                      <td className="p-3 text-center">
                        {renderBadgeStatus(peserta.status_aktivitas)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
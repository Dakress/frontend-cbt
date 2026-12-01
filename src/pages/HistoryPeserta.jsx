import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Inbox } from 'lucide-react';
import { supabase } from '../supabase';
import PesertaHeader from '../components/PesertaHeader';

export default function HistoryPeserta() {
  const navigate = useNavigate();
  const [user] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    return storedUser ? JSON.parse(storedUser) : null;
  });
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) {
      navigate('/');
      return;
    }

    const fetchHistory = async () => {
      const { data, error } = await supabase
        .from('hasil_ujian')
        .select('*, paket_soal(nama_paket, penjelasan)')
        .eq('user_id', user.id)
        .order('waktu_selesai', { ascending: false });

      if (!error && data) {
        setHistoryList(data);
      }
      setLoading(false);
    };

    fetchHistory();
  }, [navigate, user?.id]);

  const handleLogout = async () => {
    if (user?.id) {
      await supabase
        .from('users')
        .update({ status_aktivitas: 'offline' })
        .eq('id', user.id);
    }
    localStorage.removeItem('user_cbt');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <PesertaHeader
        user={user}
        activeMenu="history"
        onLogout={handleLogout}
      />

      <main className="p-4 sm:p-8 max-w-4xl mx-auto animate-fade-up">
        <div className="mb-6 sm:mb-8">
          <Link to="/peserta/dashboard" className="text-xs text-[#5E35B1] font-semibold hover:underline inline-flex items-center space-x-1 mb-2">
            <ChevronLeft className="w-4 h-4" strokeWidth={2} />
            <span>Kembali ke Beranda</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 mb-1">Riwayat & Nilai Ujian</h1>
          <p className="text-xs text-slate-600">Daftar paket ujian yang telah Anda selesaikan beserta rekap nilai dari penilai.</p>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 text-center py-10">Memuat riwayat...</p>
        ) : historyList.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl text-center border border-slate-200">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
              <Inbox className="w-6 h-6 text-slate-400" strokeWidth={1.75} />
            </div>
            <p className="text-sm text-slate-500 font-medium">Anda belum pernah menyelesaikan ujian apapun.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {historyList.map((item) => (
              <div key={item.id} className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-bold text-slate-900 text-base">{item.paket_soal?.nama_paket || 'Paket Ujian'}</h3>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${item.status === 'Dinilai' ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#FFFBEB] text-[#D97706]'}`}>
                      {item.status === 'Dinilai' ? 'Dinilai' : 'Menunggu'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-3">{item.paket_soal?.penjelasan}</p>
                  <p className="text-[11px] text-slate-600 font-medium bg-slate-50 inline-block px-3 py-1 rounded-lg border border-slate-200 tabular-nums">
                    Waktu Selesai: {new Date(item.waktu_selesai).toLocaleString('id-ID')}
                  </p>
                </div>
                
                <div className="text-right w-full md:w-auto flex flex-col md:items-end">
                  <span className="text-xs font-semibold text-slate-400 block mb-2">Total Nilai Akhir:</span>
                  <div className="flex items-center justify-between md:justify-end space-x-3 w-full">
                    {item.status === 'Dinilai' && (
                      <div className="text-xs text-slate-500 text-left md:text-right tabular-nums">
                        <p>PG: <span className="font-bold text-slate-700">{item.nilai_pg || 0}</span></p>
                        <p>Uraian: <span className="font-bold text-slate-700">{item.nilai_uraian || 0}</span></p>
                      </div>
                    )}
                    
                    {item.status === 'Dinilai' ? (
                      <span className="text-2xl font-black text-[#5E35B1] bg-[#EDE7F6] px-5 py-2.5 rounded-xl border border-purple-200 tabular-nums">
                        {item.total_nilai}
                      </span>
                    ) : (
                      <span className="text-sm font-bold text-slate-400 bg-slate-50 px-5 py-3 rounded-xl border border-slate-200">
                        Diproses
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
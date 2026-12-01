import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

export default function SelesaiUjian() {
  const [ringkasan] = useState(() => {
    const storedRingkasan = localStorage.getItem('ringkasan_selesai_ujian');
    if (storedRingkasan) {
      return JSON.parse(storedRingkasan);
    }

    const storedUser = localStorage.getItem('user_cbt');
    const user = storedUser ? JSON.parse(storedUser) : {};
    const sekarang = new Date();
    const tgl = String(sekarang.getDate()).padStart(2, '0');
    const bln = String(sekarang.getMonth() + 1).padStart(2, '0');
    const thn = sekarang.getFullYear();
    const jam = String(sekarang.getHours()).padStart(2, '0');
    const menit = String(sekarang.getMinutes()).padStart(2, '0');

    return {
      nama_paket: 'Paket Ujian',
      nama_lengkap: user.nama_lengkap || '-',
      nim_username: user.nim_username || '-',
      waktu_selesai: `${tgl}-${bln}-${thn} pukul ${jam}.${menit} WIB`
    };
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-6 sm:p-8 text-center animate-fade-up">
        <div className="w-16 h-16 bg-[#5E35B1] text-white rounded-full flex items-center justify-center mx-auto mb-6">
          <Check className="w-8 h-8" strokeWidth={2.5} />
        </div>

        <h1 className="text-2xl font-bold text-slate-900 mb-2">Terima Kasih!</h1>
        <p className="text-xs text-slate-500 mb-6">Jawaban Anda telah direkam dengan baik.</p>

        {/* Kotak Ringkasan */}
        <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 text-left space-y-3 mb-6">
          <h3 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
            {ringkasan?.nama_paket || 'Paket Ujian'}
          </h3>
          
          <div className="space-y-2 text-xs text-slate-600">
            <div className="flex justify-between items-center gap-2">
              <span className="font-medium text-slate-500">Nama</span>
              <span className="font-semibold text-slate-900 text-right">{ringkasan?.nama_lengkap || '-'}</span>
            </div>
            
            <div className="flex justify-between items-center gap-2">
              <span className="font-medium text-slate-500">ID</span>
              <span className="font-semibold text-slate-900 tabular-nums">{ringkasan?.nim_username || '-'}</span>
            </div>
            
            <div className="flex justify-between items-center gap-2">
              <span className="font-medium text-slate-500">Waktu Selesai</span>
              <span className="font-semibold text-slate-900 tabular-nums text-right">{ringkasan?.waktu_selesai || '-'}</span>
            </div>
          </div>
        </div>

        <Link 
          to="/peserta/dashboard" 
          className="min-h-[44px] flex items-center justify-center w-full bg-[#5E35B1] hover:bg-[#4527A0] text-white py-3 rounded-xl font-bold text-sm transition"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
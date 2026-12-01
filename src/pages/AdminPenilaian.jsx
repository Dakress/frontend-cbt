import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  Search,
  Download,
  Save,
  KeyRound,
  CheckCircle2,
  XCircle,
  Lightbulb,
  MousePointerClick,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '../supabase';
import * as XLSX from 'xlsx';
import AdminLayout from '../components/AdminLayout';
import Modal from '../components/Modal';
import { useDialog } from '../components/useDialog';

export default function AdminPenilaian() {
  const navigate = useNavigate();
  const { showAlert } = useDialog();
  const [adminName] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    if (!storedUser) return 'Admin';
    return JSON.parse(storedUser).nama_lengkap || 'Admin';
  });
  const [daftarHasil, setDaftarHasil] = useState([]);
  const [daftarPaket, setDaftarPaket] = useState([]);
  const [totalAkunPeserta, setTotalAkunPeserta] = useState(0);
  const [hasilAktif, setHasilAktif] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  
  const [daftarSoalPaket, setDaftarSoalPaket] = useState([]);
  const [nilaiPerSoal, setNilaiPerSoal] = useState({});

  // STATE UNTUK MODAL EXPORT EXCEL
  const [showModalExport, setShowModalExport] = useState(false);
  const [selectedPaketExport, setSelectedPaketExport] = useState('');
  const [jenisExport, setJenisExport] = useState('detail'); // 'detail' atau 'ringkasan'
  const lembarKoreksiRef = useRef(null);

  const getJawabanPgPeserta = useCallback((soalId, item = hasilAktif) => {
    if (!item?.jawaban_pg) return '';
    try {
      let pgData = item.jawaban_pg;
      if (typeof pgData === 'string') {
        pgData = JSON.parse(pgData);
      }
      return pgData[soalId] ? String(pgData[soalId]).trim().toLowerCase() : '';
    } catch {
      return '';
    }
  }, [hasilAktif]);

  const getJawabanUraianPeserta = useCallback((soalId, item = hasilAktif) => {
    if (!item?.jawaban_uraian) return '';
    try {
      let uraianData = item.jawaban_uraian;
      if (typeof uraianData === 'string') {
        uraianData = JSON.parse(uraianData);
      }
      return uraianData[soalId] || '';
    } catch {
      return item.jawaban_uraian;
    }
  }, [hasilAktif]);

  const fetchSoalByPaket = useCallback(async (paketId, currentHasilItem) => {
    const { data, error } = await supabase
      .from('soal')
      .select('*')
      .eq('paket_id', paketId)
      .order('nomor_soal', { ascending: true });

    if (!error && data) {
      setDaftarSoalPaket(data);
      
      const inisialNilai = {};
      data.forEach(soal => {
        const isPg = soal.tipe_soal === 'pg' || soal.tipe_soal === 'PG';
        
        if (isPg) {
          const jawabUser = getJawabanPgPeserta(soal.id, currentHasilItem);
          const kunciDB = soal.kunci_jawaban ? String(soal.kunci_jawaban).trim().toLowerCase() : '';
          
          if (jawabUser !== '' && jawabUser === kunciDB) {
            inisialNilai[soal.id] = 1;
          } else {
            inisialNilai[soal.id] = 0;
          }
        } else {
          inisialNilai[soal.id] = 0;
        }
      });
      setNilaiPerSoal(inisialNilai);
    }
  }, [getJawabanPgPeserta]);

  const handlePilihPeserta = useCallback((item, shouldScroll = false) => {
    setHasilAktif(item);
    if (item.paket_soal?.id) {
      fetchSoalByPaket(item.paket_soal.id, item);
    }
    if (shouldScroll && window.innerWidth < 1024) {
      setTimeout(() => {
        lembarKoreksiRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [fetchSoalByPaket]);

  const fetchDaftarPaket = useCallback(async () => {
    const { data } = await supabase.from('paket_soal').select('*');
    if (data) setDaftarPaket(data);
  }, []);

  const fetchHasilUjian = useCallback(async (activeId = null) => {
    // 1. Fetch total akun peserta terdaftar (role = 'peserta')
    const { count: countPeserta } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'peserta');
    
    if (countPeserta !== null) setTotalAkunPeserta(countPeserta);

    // 2. Fetch data hasil ujian
    const { data, error } = await supabase
      .from('hasil_ujian')
      .select('*, users(nama_lengkap, nim_username), paket_soal(id, nama_paket, penjelasan)')
      .order('waktu_selesai', { ascending: false });

    if (error) {
      console.error("Error Fetch Supabase:", error);
      showAlert({ type: 'error', message: 'Terjadi kesalahan saat memuat data dari database.' });
    } else if (data) {
      setDaftarHasil(data);
      if (data.length > 0 && !activeId) {
        handlePilihPeserta(data[0]);
      } else if (activeId) {
        const updatedActive = data.find(item => item.id === activeId);
        if (updatedActive) setHasilAktif(updatedActive);
      }
    }
  }, [handlePilihPeserta, showAlert]);

  useEffect(() => {
    const storedUser = localStorage.getItem('user_cbt');
    if (!storedUser) {
      navigate('/');
      return;
    }

    const parsed = JSON.parse(storedUser);
    if (parsed.role !== 'admin') {
      showAlert({ type: 'error', title: 'Akses Ditolak', message: 'Anda terdeteksi sebagai Peserta.' });
      navigate('/peserta/dashboard');
      return;
    }

    const init = async () => {
      await Promise.all([fetchHasilUjian(), fetchDaftarPaket()]);
    };
    init();
  }, [navigate, fetchHasilUjian, fetchDaftarPaket, showAlert]);

  const handleUbahNilaiSoal = (idSoal, nilai) => {
    setNilaiPerSoal(prev => ({
      ...prev,
      [idSoal]: parseInt(nilai) || 0
    }));
  };

  const handleSimpanNilai = async () => {
    if (!hasilAktif) return;

    let totalPg = 0;
    let totalUraian = 0;

    daftarSoalPaket.forEach(soal => {
      const perolehan = nilaiPerSoal[soal.id] || 0;
      const isPg = soal.tipe_soal === 'pg' || soal.tipe_soal === 'PG';
      if (isPg) {
        totalPg += perolehan;
      } else {
        totalUraian += perolehan;
      }
    });

    const totalAkhir = totalPg + totalUraian;

    const { error } = await supabase
      .from('hasil_ujian')
      .update({
        nilai_pg: totalPg,
        nilai_uraian: totalUraian,
        total_nilai: totalAkhir,
        status: 'Dinilai'
      })
      .eq('id', hasilAktif.id);

    if (!error) {
      showAlert({
        type: 'success',
        title: 'Nilai Berhasil Disimpan',
        message: `Total PG: ${totalPg}\nTotal Uraian: ${totalUraian}\nNilai Akhir: ${totalAkhir}`,
      });
      fetchHasilUjian(hasilAktif.id);
    } else {
      console.error("Gagal simpan nilai:", error);
      showAlert({ type: 'error', message: 'Gagal menyimpan nilai ke database.' });
    }
  };

  // ==========================================
  // EXPORT RINGKASAN REKAPITULASI SEMUA PESERTA
  // ==========================================
  const handleExportRingkasan = () => {
    if (daftarHasil.length === 0) {
      showAlert({ type: 'warning', message: 'Tidak ada data untuk diexport.' });
      return;
    }

    const rows = daftarHasil.map((item, index) => ({
      'No': index + 1,
      'Nama Peserta': item.users?.nama_lengkap || 'Tanpa Nama',
      'NIM / Username': item.users?.nim_username || '-',
      'Paket Ujian': item.paket_soal?.nama_paket || '-',
      'Nilai PG': item.nilai_pg || 0,
      'Nilai Uraian': item.nilai_uraian || 0,
      'Total Nilai': item.total_nilai || 0,
      'Status': item.status || 'Menunggu',
      'Waktu Selesai': item.waktu_selesai ? new Date(item.waktu_selesai).toLocaleString('id-ID') : '-'
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Ringkasan Nilai');
    XLSX.writeFile(workbook, `Ringkasan_Nilai_CBT_Semua_Peserta.xlsx`);
    setShowModalExport(false);
  };

  // ==============================================================
  // EXPORT DETAIL PER PAKET (MENGGUNAKAN TEKS SOAL SEBAGAI HEADER)
  // ==============================================================
  const handleExportDetailPaket = async () => {
    if (!selectedPaketExport) {
      showAlert({ type: 'warning', message: 'Silakan pilih Paket Ujian terlebih dahulu!' });
      return;
    }

    // 1. Fetch semua daftar soal berdasarkan paket_id yang dipilih (urut nomor_soal)
    const { data: listSoal, error: errSoal } = await supabase
      .from('soal')
      .select('*')
      .eq('paket_id', selectedPaketExport)
      .order('nomor_soal', { ascending: true });

    if (errSoal || !listSoal || listSoal.length === 0) {
      showAlert({ type: 'warning', message: 'Gagal mengambil daftar soal atau paket ini belum memiliki soal!' });
      return;
    }

    // 2. Filter hasil ujian khusus peserta yang mengerjakan paket ini
    const hasilPaketIni = daftarHasil.filter(h => h.paket_id === selectedPaketExport);

    if (hasilPaketIni.length === 0) {
      showAlert({ type: 'info', message: 'Belum ada peserta yang mengerjakan paket ini!' });
      return;
    }

    const infoPaket = daftarPaket.find(p => p.id === selectedPaketExport);
    const namaPaketStr = infoPaket?.nama_paket || 'Paket';

    // 3. Matriks data baris Excel
    const excelRows = hasilPaketIni.map((item, index) => {
      // Parse jawaban PG & Uraian dari JSON
      const jawabanPgObj = typeof item.jawaban_pg === 'string' ? JSON.parse(item.jawaban_pg || '{}') : (item.jawaban_pg || {});
      let jawabanUraianObj = {};
      try {
        jawabanUraianObj = typeof item.jawaban_uraian === 'string' ? JSON.parse(item.jawaban_uraian || '{}') : (item.jawaban_uraian || {});
      } catch {
        jawabanUraianObj = {};
      }

      // Metadata Dasar Peserta
      const rowData = {
        'No': index + 1,
        'Nama Peserta': item.users?.nama_lengkap || 'Tanpa Nama',
        'NIM / Username': item.users?.nim_username || '-',
        'Paket Ujian': namaPaketStr,
        'Total Nilai': item.total_nilai || 0,
        'Nilai PG': item.nilai_pg || 0,
        'Nilai Uraian': item.nilai_uraian || 0,
        'Status': item.status || 'Menunggu',
        'Waktu Selesai': item.waktu_selesai ? new Date(item.waktu_selesai).toLocaleString('id-ID') : '-'
      };

      // Buat Kolom Dinamis Menggunakan TEKS PERTANYAAN SOAL Langsung Sebagai Header Excel
      listSoal.forEach((soal) => {
        const noSoal = soal.nomor_soal;
        // Bersihkan enter / newlines agar judul header Excel tetap rapi satu baris
        const teksSoalClean = soal.pertanyaan 
          ? soal.pertanyaan.replace(/\r?\n|\r/g, ' ').replace(/\s+/g, ' ').trim() 
          : '';

        if (soal.tipe_soal === 'pg' || soal.tipe_soal === 'PG') {
          const jawabUser = jawabanPgObj[soal.id] ? String(jawabanPgObj[soal.id]).toUpperCase() : '-';
          const kunci = soal.kunci_jawaban ? String(soal.kunci_jawaban).toUpperCase() : '';
          
          // Logika Poin PG: 1 jika BENAR, 0 jika SALAH
          const poinPg = (jawabUser !== '-' && jawabUser === kunci) ? 1 : 0;

          rowData[`Soal ${noSoal}: ${teksSoalClean} [Jawaban]`] = jawabUser;
          rowData[`Soal ${noSoal}: ${teksSoalClean} [Poin]`] = poinPg;

        } else if (soal.tipe_soal === 'uraian') {
          const teksUraian = jawabanUraianObj[soal.id] || 'Tidak Menjawab';
          rowData[`Soal ${noSoal}: ${teksSoalClean}`] = teksUraian;
        }
      });

      return rowData;
    });

    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `Detail ${namaPaketStr}`);
    XLSX.writeFile(workbook, `Detail_Jawaban_CBT_${namaPaketStr.replace(/\s+/g, '_')}.xlsx`);

    setShowModalExport(false);
  };

  const handleExportPerAkunExcel = () => {
    if (!hasilAktif) {
      showAlert({ type: 'warning', message: 'Pilih akun peserta terlebih dahulu!' });
      return;
    }

    let csvContent = "\uFEFF";
    csvContent += "Laporan Hasil Ujian Peserta\r\n";
    csvContent += `Nama Peserta;${hasilAktif.users?.nama_lengkap || '-'}\r\n`;
    csvContent += `NIM / Username;${hasilAktif.users?.nim_username || '-'}\r\n`;
    csvContent += `Paket Ujian;${hasilAktif.paket_soal?.nama_paket || '-'}\r\n`;
    csvContent += `Total Nilai Akhir;${hitungTotalRealtime()}\r\n\r\n`;
    
    csvContent += "No;Tipe Soal;Pertanyaan;Kunci Jawaban;Jawaban Peserta;Poin Diberikan\r\n";

    daftarSoalPaket.forEach((soal, index) => {
      let jawabanDisplay = 'TIDAK MENJAWAB';
      let kunciDisplay = soal.kunci_jawaban ? String(soal.kunci_jawaban).toUpperCase() : '-';
      const isPg = soal.tipe_soal === 'pg' || soal.tipe_soal === 'PG';

      if (isPg) {
        const p = getJawabanPgPeserta(soal.id);
        if (p) jawabanDisplay = p.toUpperCase();
      } else {
        kunciDisplay = 'N/A (Uraian)';
        const u = getJawabanUraianPeserta(soal.id);
        if (u) jawabanDisplay = u;
      }
      
      const poin = nilaiPerSoal[soal.id] || 0;

      const row = [
        index + 1,
        isPg ? 'PILIHAN GANDA' : 'URAIAN',
        `"${soal.pertanyaan.replace(/"/g, '""')}"`,
        `"${kunciDisplay}"`,
        `"${jawabanDisplay.replace(/"/g, '""')}"`,
        poin
      ];
      csvContent += row.join(";") + "\r\n";
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Detail_Nilai_${hasilAktif.users?.nama_lengkap || 'Peserta'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleLogout = () => {
    localStorage.removeItem('user_cbt');
    navigate('/');
  };

  const filteredHasil = daftarHasil.filter(item => {
    const nama = String(item.users?.nama_lengkap || '').toLowerCase();
    const nim = String(item.users?.nim_username || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    const matchSearch = nama.includes(query) || nim.includes(query);

    if (filterStatus === 'Semua') {
      return matchSearch;
    } else if (filterStatus === 'Menunggu') {
      return matchSearch && item.status !== 'Dinilai';
    } else if (filterStatus === 'Dinilai') {
      return matchSearch && item.status === 'Dinilai';
    }
    return matchSearch;
  });

  const hitungTotalRealtime = () => {
    return Object.values(nilaiPerSoal).reduce((acc, curr) => acc + curr, 0);
  };

  const hitungJumlahKata = (teks) => {
    if (!teks || !String(teks).trim()) return 0;
    return String(teks).trim().split(/\s+/).length;
  };

  const berikutnyaMenunggu = daftarHasil.find(
    (item) => item.status !== 'Dinilai' && item.id !== hasilAktif?.id
  );

  // Hitung statistik peserta unik yang sudah ujian
  const pesertaSudahUjianSet = new Set(daftarHasil.map(item => item.users?.nim_username || item.user_id));
  const jumlahSudahUjian = pesertaSudahUjianSet.size;
  const jumlahBelumUjian = Math.max(0, totalAkunPeserta - jumlahSudahUjian);

  return (
    <AdminLayout
      title="Koreksi & Penilaian Ujian"
      subtitle="Pilih akun peserta untuk memberikan nilai manual per soal secara terpisah"
      adminName={adminName}
      activeMenu="penilaian"
      onLogout={handleLogout}
      headerActions={
        <button 
          onClick={() => setShowModalExport(true)}
          className="min-h-[44px] bg-[#059669] hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2"
        >
          <FileSpreadsheet className="w-4 h-4" strokeWidth={1.75} />
          <span>Export ke Excel</span>
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-none">
        {/* LEFT SIDE: DAFTAR PESERTA & STATISTIK */}
        <div className="lg:col-span-4 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 h-fit space-y-4">
          
          {/* WIDGET STATISTIK PESERTA REALTIME */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pb-3 border-b border-slate-200">
            <div className="bg-[#EDE7F6] p-2.5 rounded-xl border border-purple-200 text-center">
              <p className="text-[10px] text-[#5E35B1] font-bold uppercase">Total Peserta</p>
              <p className="text-lg font-black text-[#5E35B1] tabular-nums">{totalAkunPeserta}</p>
            </div>
            <div className="bg-[#ECFDF5] p-2.5 rounded-xl border border-emerald-200 text-center">
              <p className="text-[10px] text-[#059669] font-bold uppercase">Sudah Ujian</p>
              <p className="text-lg font-black text-[#059669] tabular-nums">{jumlahSudahUjian}</p>
            </div>
            <div className="bg-[#FFFBEB] p-2.5 rounded-xl border border-amber-200 text-center">
              <p className="text-[10px] text-[#D97706] font-bold uppercase">Belum Ujian</p>
              <p className="text-lg font-black text-[#D97706] tabular-nums">{jumlahBelumUjian}</p>
            </div>
          </div>

          <h2 className="text-sm font-semibold text-slate-900">Pilih Akun Peserta</h2>
          
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau NIM..."
              className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-base sm:text-xs outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
            {['Semua', 'Menunggu', 'Dinilai'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`min-h-[36px] py-1.5 text-[11px] font-bold rounded-md transition ${filterStatus === status ? 'bg-[#5E35B1] text-white' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-72 lg:max-h-[500px] overflow-y-auto pr-1">
            {filteredHasil.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">Tidak ada data peserta ditemukan.</p>
            ) : (
              filteredHasil.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => handlePilihPeserta(item, true)}
                  className={`p-3 rounded-xl border transition cursor-pointer flex justify-between items-center gap-2 ${hasilAktif?.id === item.id ? 'bg-[#EDE7F6] border-[#5E35B1]' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'}`}
                >
                  <div className="min-w-0">
                    <h3 className="font-bold text-xs text-slate-900 truncate">{item.users?.nama_lengkap || 'Peserta'}</h3>
                    <p className="text-[11px] text-slate-500 truncate">NIM: {item.users?.nim_username || '-'} | {item.paket_soal?.nama_paket || 'Paket'}</p>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-semibold shrink-0 ${item.status === 'Dinilai' ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#FFFBEB] text-[#D97706]'}`}>
                    {item.status === 'Dinilai' ? 'Dinilai' : 'Menunggu'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT SIDE: LEMBAR JAWABAN & PENILAIAN */}
        <div ref={lembarKoreksiRef} className="lg:col-span-8 min-w-0 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 space-y-6">
          {hasilAktif ? (
            <>
              <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 pb-4 border-b border-slate-200 lg:sticky lg:top-0 bg-white z-10 pt-1">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 truncate">Menilai: {hasilAktif.users?.nama_lengkap} ({hasilAktif.users?.nim_username})</h2>
                  <p className="text-xs text-slate-500">
                    Mengerjakan: {hasilAktif.paket_soal?.nama_paket} | Status: <span className={`font-bold ${hasilAktif.status === 'Dinilai' ? 'text-[#059669]' : 'text-[#D97706]'}`}>{hasilAktif.status}</span>
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3">
                  <button 
                    onClick={handleExportPerAkunExcel}
                    className="min-h-[44px] bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center space-x-1.5"
                  >
                    <Download className="w-4 h-4" strokeWidth={1.75} />
                    <span>Export Akun</span>
                  </button>

                  <div className="text-center bg-[#EDE7F6] px-3 py-1.5 rounded-xl border border-purple-200">
                    <p className="text-[9px] text-[#5E35B1] uppercase font-bold tracking-wider mb-0.5">TOTAL REALTIME</p>
                    <p className="text-xl font-black text-[#5E35B1] leading-none tabular-nums">{hitungTotalRealtime()}</p>
                  </div>

                  <button onClick={handleSimpanNilai} className="col-span-2 sm:col-span-1 min-h-[44px] bg-[#5E35B1] hover:bg-[#4527A0] active:scale-[0.98] text-white px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center space-x-1.5">
                    <Save className="w-4 h-4" strokeWidth={1.75} />
                    <span>Simpan Penilaian</span>
                  </button>

                  {berikutnyaMenunggu && (
                    <button
                      type="button"
                      onClick={() => handlePilihPeserta(berikutnyaMenunggu, true)}
                      className="col-span-2 sm:col-span-1 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center space-x-1"
                    >
                      <span>Berikutnya</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={2} />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4 pt-1">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 border-b border-slate-200 pb-3">
                  <h3 className="text-sm font-semibold text-slate-900">Lembar Jawaban Per Soal (Pilihan Ganda & Uraian)</h3>
                  <span className="text-[11px] bg-[#EDE7F6] text-[#5E35B1] px-2.5 py-1 rounded-lg font-medium inline-flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span>PG dikoreksi otomatis (1 jika Benar). Isi poin Uraian secara manual.</span>
                  </span>
                </div>
                
                {daftarSoalPaket.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">Tidak ada soal ditemukan pada paket ini.</p>
                ) : (
                  daftarSoalPaket.map((soal, index) => {
                    const pilihanPgPeserta = getJawabanPgPeserta(soal.id);
                    const teksUraianPeserta = getJawabanUraianPeserta(soal.id);
                    const isPg = soal.tipe_soal === 'pg' || soal.tipe_soal === 'PG';
                    const kunciDB = soal.kunci_jawaban ? String(soal.kunci_jawaban).trim().toLowerCase() : '';
                    const isBenar = isPg && pilihanPgPeserta !== '' && pilihanPgPeserta === kunciDB;

                    return (
                      <div key={soal.id} className={`p-4 rounded-xl border transition space-y-3 ${isPg ? (isBenar ? 'border-emerald-300 bg-[#ECFDF5]/40' : 'border-slate-200 bg-slate-50') : 'border-purple-200 bg-[#EDE7F6]/20'}`}>
                        
                        <div className="flex flex-wrap justify-between items-center gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${isPg ? 'bg-blue-100 text-blue-700' : 'bg-[#EDE7F6] text-[#5E35B1]'}`}>
                              {isPg ? 'Pilihan Ganda' : 'Uraian / Analisis'}
                            </span>
                            <span className="text-xs font-bold text-slate-800">Soal No. {index + 1}</span>
                            
                            {isPg && (
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${isBenar ? 'bg-[#ECFDF5] text-[#059669] border border-emerald-300' : 'bg-[#FEF2F2] text-[#DC2626] border border-red-300'}`}>
                                {isBenar ? <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} /> : <XCircle className="w-3.5 h-3.5" strokeWidth={2} />}
                                <span>{isBenar ? 'BENAR (+1)' : 'SALAH (0)'}</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center space-x-2">
                            <label className="text-[11px] font-bold text-slate-600">Poin / Nilai:</label>
                            <input 
                              type="number"
                              min="0"
                              value={nilaiPerSoal[soal.id] ?? 0}
                              onChange={(e) => handleUbahNilaiSoal(soal.id, e.target.value)}
                              className="w-20 p-1.5 border border-slate-200 rounded-lg text-sm font-bold text-center bg-white outline-none focus:ring-2 focus:ring-[#5E35B1] tabular-nums"
                            />
                          </div>
                        </div>

                        <p className="text-sm text-slate-900 font-semibold leading-relaxed whitespace-pre-line">{soal.pertanyaan}</p>
                        
                        {isPg && (
                          <div className="space-y-2 pt-1">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-700">
                              {['a', 'b', 'c', 'd'].map((opt) => {
                                const isDipilihPeserta = pilihanPgPeserta === opt;
                                const isKunci = kunciDB === opt;

                                let styleOpt = "border-slate-200 bg-white text-slate-700";
                                if (isDipilihPeserta && isKunci) {
                                  styleOpt = "bg-[#ECFDF5] border-emerald-500 font-bold text-[#059669]";
                                } else if (isDipilihPeserta && !isKunci) {
                                  styleOpt = "bg-[#FEF2F2] border-red-400 font-bold text-[#DC2626]";
                                } else if (isKunci) {
                                  styleOpt = "bg-blue-50 border-blue-400 font-bold text-blue-800";
                                }

                                return (
                                  <div 
                                    key={opt} 
                                    className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${styleOpt}`}
                                  >
                                    <span>{opt.toUpperCase()}. {soal[`opsi_${opt}`]}</span>
                                    <span className="text-[10px] shrink-0">
                                      {isDipilihPeserta && 'Dipilih'}
                                      {isDipilihPeserta && isKunci && ' • '}
                                      {isKunci && 'KUNCI'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 text-xs bg-white p-2.5 rounded-lg border border-slate-200 mt-1">
                              <p className="text-slate-600">
                                Jawaban Peserta: <span className="font-bold uppercase text-[#5E35B1]">{pilihanPgPeserta || 'Tidak Menjawab'}</span>
                              </p>
                              <p className="text-slate-600 inline-flex items-center gap-1">
                                <KeyRound className="w-3.5 h-3.5 text-[#059669]" strokeWidth={1.75} />
                                <span>Kunci Resmi: <span className="font-bold uppercase text-[#059669]">{kunciDB || '-'}</span></span>
                              </p>
                            </div>
                          </div>
                        )}

                        {!isPg && (() => {
                          const jumlahKataEsai = hitungJumlahKata(teksUraianPeserta);
                          return (
                            <div className="pt-1 space-y-1.5">
                              <div className="flex justify-between items-center gap-2">
                                <p className="text-[11px] font-bold text-slate-600">Jawaban / Esai Peserta untuk soal ini:</p>
                                {teksUraianPeserta && (
                                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded tabular-nums ${
                                    jumlahKataEsai >= 100 && jumlahKataEsai <= 150
                                      ? 'bg-[#ECFDF5] text-[#059669]'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}>
                                    {jumlahKataEsai} kata
                                  </span>
                                )}
                              </div>
                              <div className="p-3.5 bg-white border border-amber-300 rounded-lg text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                                {teksUraianPeserta || <span className="italic text-slate-400">Peserta tidak menuliskan jawaban untuk soal ini.</span>}
                              </div>
                            </div>
                          );
                        })()}

                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                <MousePointerClick className="w-6 h-6 text-slate-400" strokeWidth={1.75} />
              </div>
              <p className="text-sm font-medium text-slate-600">Pilih salah satu peserta pada daftar</p>
              <p className="text-xs mt-1">untuk mulai memberikan penilaian manual per soal secara terpisah.</p>
            </div>
          )}
        </div>
      </div>

      {/* MODAL POP-UP PILIH EXPORT EXCEL */}
      <Modal
        isOpen={showModalExport}
        onClose={() => setShowModalExport(false)}
        title={
          <span className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#059669]" strokeWidth={1.75} />
            <span>Export Data Ujian ke Excel</span>
          </span>
        }
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShowModalExport(false)}
              className="min-h-[48px] px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-sm font-semibold transition"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={jenisExport === 'detail' ? handleExportDetailPaket : handleExportRingkasan}
              className="min-h-[48px] px-4 py-2 bg-[#059669] hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" strokeWidth={1.75} />
              <span>Download</span>
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-2">Pilih Tipe Export:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setJenisExport('detail')}
                className={`p-3.5 rounded-xl border text-xs font-semibold text-left transition ${jenisExport === 'detail' ? 'border-[#5E35B1] bg-[#EDE7F6] text-[#5E35B1]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                <p className="font-bold text-sm">1. Detail Per Paket</p>
                <p className="text-[11px] opacity-75 mt-1">Termasuk jawaban &amp; poin per soal (Google Form style)</p>
              </button>

              <button
                type="button"
                onClick={() => setJenisExport('ringkasan')}
                className={`p-3.5 rounded-xl border text-xs font-semibold text-left transition ${jenisExport === 'ringkasan' ? 'border-[#5E35B1] bg-[#EDE7F6] text-[#5E35B1]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                <p className="font-bold text-sm">2. Ringkasan Nilai</p>
                <p className="text-[11px] opacity-75 mt-1">Rekapitulasi total nilai semua peserta</p>
              </button>
            </div>
          </div>

          {jenisExport === 'detail' && (
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Pilih Paket Ujian:</label>
              <select
                value={selectedPaketExport}
                onChange={(e) => setSelectedPaketExport(e.target.value)}
                className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1] bg-white"
              >
                <option value="">-- Pilih Paket / Tipe Ujian --</option>
                {daftarPaket.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama_paket} ({p.penjelasan || 'Tanpa Keterangan'})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </Modal>
    </AdminLayout>
  );
}
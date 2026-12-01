import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react';
import { supabase } from '../supabase';
import AdminLayout from '../components/AdminLayout';
import Modal from '../components/Modal';
import { useDialog } from '../components/useDialog';

export default function AdminSesiUjian() {
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useDialog();
  const [adminName] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    if (!storedUser) return 'Admin';
    return JSON.parse(storedUser).nama_lengkap || 'Admin';
  });
  const [daftarSesi, setDaftarSesi] = useState([]);
  const [daftarPaket, setDaftarPaket] = useState([]);
  
  // State Modal & Form Mode (Tambah / Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedSesiId, setSelectedSesiId] = useState(null);

  const [namaSesi, setNamaSesi] = useState('');
  const [paketId, setPaketId] = useState('');
  const [durasiMenit, setDurasiMenit] = useState('60');
  const [jadwalMulai, setJadwalMulai] = useState('');
  const [jadwalSelesai, setJadwalSelesai] = useState('');
  const [kodeToken, setKodeToken] = useState('');
  const [bolehUlang, setBolehUlang] = useState(false);

  const fetchSesi = useCallback(async () => {
    const { data, error } = await supabase
      .from('sesi_ujian')
      .select('*, paket_soal(nama_paket)');

    if (error) {
      console.error("Error Fetch Sesi Ujian:", error);
    } else if (data) {
      setDaftarSesi(data);
    }
  }, []);

  const fetchPaket = useCallback(async () => {
    const { data, error } = await supabase.from('paket_soal').select('*');
    if (!error && data) {
      setDaftarPaket(data);
      setPaketId(prev => prev || (data.length > 0 ? data[0].id : ''));
    }
  }, []);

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
      await Promise.all([fetchSesi(), fetchPaket()]);
    };
    init();
  }, [navigate, fetchSesi, fetchPaket, showAlert]);

  const generateTokenRandom = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let token = '';
    for (let i = 0; i < 5; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setKodeToken(token);
  };

  // Helper konversi ISO UTC ke format lokal input datetime-local (YYYY-MM-DDTHH:mm)
  const formatIsoToInput = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const tzOffset = date.getTimezoneOffset() * 60000;
    const localISOTime = new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
    return localISOTime;
  };

  const handleBukaModalTambah = () => {
    setIsEditMode(false);
    setSelectedSesiId(null);
    setNamaSesi('');
    if (daftarPaket.length > 0) setPaketId(daftarPaket[0].id);
    setDurasiMenit('60');
    setJadwalMulai('');
    setJadwalSelesai('');
    setBolehUlang(false);
    generateTokenRandom();
    setModalOpen(true);
  };

  const handleBukaModalEdit = (sesi) => {
    setIsEditMode(true);
    setSelectedSesiId(sesi.id);
    setNamaSesi(sesi.nama_sesi || '');
    setPaketId(sesi.paket_id || (daftarPaket.length > 0 ? daftarPaket[0].id : ''));
    setDurasiMenit(String(sesi.durasi_menit || 60));
    setJadwalMulai(formatIsoToInput(sesi.jadwal_mulai));
    setJadwalSelesai(formatIsoToInput(sesi.jadwal_selesai));
    setKodeToken(sesi.kode_token || '');
    setBolehUlang(Boolean(sesi.boleh_ulang));
    setModalOpen(true);
  };

  const handleSimpanSesi = async (e) => {
    e.preventDefault();
    if (!namaSesi || !paketId || !kodeToken) return;

    const formatWaktuLokal = (val) => {
      if (!val) return null;
      return new Date(val).toISOString();
    };

    const payload = {
      nama_sesi: namaSesi,
      paket_id: paketId,
      durasi_menit: parseInt(durasiMenit) || 60,
      jadwal_mulai: formatWaktuLokal(jadwalMulai),
      jadwal_selesai: formatWaktuLokal(jadwalSelesai),
      kode_token: kodeToken.toUpperCase(),
      boleh_ulang: bolehUlang
    };

    if (isEditMode) {
      // Update sesi yang sudah ada
      const { error } = await supabase
        .from('sesi_ujian')
        .update(payload)
        .eq('id', selectedSesiId);

      if (!error) {
        showAlert({ type: 'success', message: 'Sesi ujian berhasil diperbarui!' });
        setModalOpen(false);
        fetchSesi();
      } else {
        showAlert({ type: 'error', message: 'Gagal mengupdate sesi ujian: ' + error.message });
      }
    } else {
      // Buat sesi ujian baru
      const { error } = await supabase
        .from('sesi_ujian')
        .insert([payload]);

      if (!error) {
        showAlert({ type: 'success', message: 'Sesi ujian baru berhasil dibuat!' });
        setModalOpen(false);
        fetchSesi();
      } else {
        showAlert({ type: 'error', message: 'Gagal membuat sesi ujian: ' + error.message });
      }
    }
  };

  const handleHapusSesi = async (id, nama) => {
    const ok = await showConfirm({
      title: 'Hapus Sesi Ujian',
      message: `Yakin ingin menghapus sesi ujian "${nama}"?`,
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (ok) {
      const { error } = await supabase.from('sesi_ujian').delete().eq('id', id);
      if (!error) {
        fetchSesi();
      } else {
        showAlert({ type: 'error', message: 'Gagal menghapus sesi: ' + error.message });
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user_cbt');
    navigate('/');
  };

  // Helper tampilan jadwal waktu yang rapi (Mulai s/d Selesai)
  const renderFormatJadwal = (mulai, selesai) => {
    if (!mulai && !selesai) {
      return <span className="text-gray-400 italic">Bebas / Kapan Saja</span>;
    }

    const formatTgl = (iso) => {
      if (!iso) return '-';
      return new Date(iso).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short'
      });
    };

    return (
      <div className="space-y-0.5">
        <div className="text-emerald-700 font-semibold">
          <span className="text-[10px] text-gray-400 font-normal mr-1">Mulai:</span>
          {mulai ? formatTgl(mulai) : 'Langsung Buka'}
        </div>
        <div className="text-rose-600 font-semibold">
          <span className="text-[10px] text-gray-400 font-normal mr-1">Sampai:</span>
          {selesai ? formatTgl(selesai) : 'Tanpa Batas'}
        </div>
      </div>
    );
  };

  return (
    <AdminLayout
      title="Sesi Ujian & Manajemen Token"
      subtitle="Atur jadwal pelaksanaan dan token unik untuk akses ujian peserta"
      adminName={adminName}
      activeMenu="sesi-ujian"
      onLogout={handleLogout}
      headerActions={
        <button 
          onClick={handleBukaModalTambah}
          className="min-h-[44px] bg-[#5E35B1] hover:bg-[#4527A0] text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>Buat Sesi Baru</span>
        </button>
      }
    >
      {/* Mobile Card View Sesi Ujian */}
      <div className="md:hidden space-y-3">
        {daftarSesi.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-400">
            Belum ada sesi ujian yang dibuat.
          </div>
        ) : (
          daftarSesi.map((sesi) => (
            <div key={sesi.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-slate-900 truncate">{sesi.nama_sesi}</h3>
                  <p className="text-xs font-medium text-[#5E35B1] mt-0.5">{sesi.paket_soal?.nama_paket || 'Paket Umum'}</p>
                </div>
                <span className="font-mono font-bold text-xs text-[#5E35B1] bg-[#EDE7F6] px-2.5 py-1 rounded-md tracking-wider shrink-0">
                  {sesi.kode_token}
                </span>
              </div>
              <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold tabular-nums">Durasi: {sesi.durasi_menit || 60} Menit</p>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${sesi.boleh_ulang ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-slate-100 text-slate-600'}`}>
                    {sesi.boleh_ulang ? 'Boleh Berulang' : 'Hanya 1x'}
                  </span>
                </div>
                {renderFormatJadwal(sesi.jadwal_mulai, sesi.jadwal_selesai)}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleBukaModalEdit(sesi)}
                  className="min-h-[40px] bg-[#D97706] hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center justify-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleHapusSesi(sesi.id, sesi.nama_sesi)}
                  className="min-h-[40px] bg-[#DC2626] hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View Sesi Ujian */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-[11px] uppercase tracking-wider border-b border-slate-200">
                <th className="p-4 font-bold">Nama Sesi</th>
                <th className="p-4 font-bold">Paket Soal</th>
                <th className="p-4 font-bold">Durasi</th>
                <th className="p-4 font-bold">Jadwal Akses (Mulai s/d Selesai)</th>
                <th className="p-4 font-bold">Kode Token</th>
                <th className="p-4 font-bold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
              {daftarSesi.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">Belum ada sesi ujian yang dibuat.</td>
                </tr>
              ) : (
                daftarSesi.map((sesi) => (
                  <tr key={sesi.id} className="hover:bg-[#EDE7F6]/40 transition">
                    <td className="p-4 font-semibold text-slate-900">
                      <div>{sesi.nama_sesi}</div>
                      <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded ${sesi.boleh_ulang ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-slate-100 text-slate-600'}`}>
                        {sesi.boleh_ulang ? 'Boleh Berulang' : 'Hanya 1x'}
                      </span>
                    </td>
                    <td className="p-4 font-medium text-[#5E35B1]">{sesi.paket_soal?.nama_paket || 'Paket Umum'}</td>
                    <td className="p-4 font-semibold text-slate-700 tabular-nums">{sesi.durasi_menit || 60} Menit</td>
                    <td className="p-4">
                      {renderFormatJadwal(sesi.jadwal_mulai, sesi.jadwal_selesai)}
                    </td>
                    <td className="p-4">
                      <span className="inline-block font-mono font-bold text-[#5E35B1] bg-[#EDE7F6] px-3 py-1 rounded-md tracking-wider">
                        {sesi.kode_token}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="inline-flex items-center gap-2">
                        <button 
                          onClick={() => handleBukaModalEdit(sesi)} 
                          className="min-h-[36px] bg-[#D97706] hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Edit</span>
                        </button>
                        <button 
                          onClick={() => handleHapusSesi(sesi.id, sesi.nama_sesi)} 
                          className="min-h-[36px] bg-[#DC2626] hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit Sesi Ujian */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={isEditMode ? 'Edit Sesi Ujian' : 'Buat Sesi Ujian Baru'}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[48px] px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-sm font-semibold transition"
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-sesi-ujian"
              className="min-h-[48px] px-4 py-2 bg-[#5E35B1] hover:bg-[#4527A0] text-white rounded-xl text-sm font-semibold transition"
            >
              {isEditMode ? 'Simpan Perubahan' : 'Buat Sesi'}
            </button>
          </div>
        }
      >
        <form id="form-sesi-ujian" onSubmit={handleSimpanSesi} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Nama Sesi</label>
            <input 
              type="text" 
              required
              value={namaSesi}
              onChange={(e) => setNamaSesi(e.target.value)}
              placeholder="Contoh: Sesi 1 - Gelombang 1" 
              className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Pilih Paket Soal</label>
            <select 
              value={paketId}
              onChange={(e) => setPaketId(e.target.value)}
              className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1] bg-white"
            >
              {daftarPaket.map((p) => (
                <option key={p.id} value={p.id}>{p.nama_paket}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Durasi Ujian (Menit)</label>
            <input 
              type="number" 
              required
              value={durasiMenit}
              onChange={(e) => setDurasiMenit(e.target.value)}
              placeholder="Contoh: 90" 
              className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
          </div>

          <div className="space-y-3">
            {[
              { label: 'Jadwal Mulai', value: jadwalMulai, setter: setJadwalMulai, defaultTime: '08:00' },
              { label: 'Jadwal Selesai', value: jadwalSelesai, setter: setJadwalSelesai, defaultTime: '17:00' },
            ].map(({ label, value, setter, defaultTime }) => {
              const [datePart, timePart] = value ? value.split('T') : ['', ''];
              return (
                <div key={label} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">{label}</label>
                    {value && (
                      <button
                        type="button"
                        onClick={() => setter('')}
                        className="text-[11px] font-semibold text-slate-500 hover:text-[#DC2626]"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] font-medium text-slate-500 mb-1">Tanggal</span>
                      <input
                        type="date"
                        value={datePart}
                        onChange={(e) => {
                          const d = e.target.value;
                          if (!d) setter('');
                          else setter(`${d}T${timePart || defaultTime}`);
                        }}
                        className="w-full min-h-[44px] p-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#5E35B1]"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-medium text-slate-500 mb-1">Jam</span>
                      <input
                        type="time"
                        value={timePart}
                        onChange={(e) => {
                          const t = e.target.value;
                          if (!t && !datePart) setter('');
                          else {
                            const today = new Date();
                            const fallbackDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                            setter(`${datePart || fallbackDate}T${t || defaultTime}`);
                          }
                        }}
                        className="w-full min-h-[44px] p-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#5E35B1]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Kode Token Ujian</label>
            <div className="flex space-x-2">
              <input 
                type="text" 
                required
                value={kodeToken}
                onChange={(e) => setKodeToken(e.target.value.toUpperCase())}
                className="flex-1 p-3 border border-slate-200 rounded-xl text-base sm:text-sm font-mono font-bold tracking-widest text-center uppercase focus:ring-2 focus:ring-[#5E35B1]"
              />
              <button 
                type="button" 
                onClick={generateTokenRandom}
                className="min-h-[48px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" strokeWidth={1.75} />
                <span>Acak</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Batas Pengerjaan Peserta</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBolehUlang(false)}
                className={`min-h-[44px] p-2.5 rounded-xl border text-xs font-semibold transition ${!bolehUlang ? 'border-[#5E35B1] bg-[#EDE7F6] text-[#5E35B1]' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
              >
                Hanya 1x
              </button>
              <button
                type="button"
                onClick={() => setBolehUlang(true)}
                className={`min-h-[44px] p-2.5 rounded-xl border text-xs font-semibold transition ${bolehUlang ? 'border-[#059669] bg-[#ECFDF5] text-[#059669]' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
              >
                Boleh Berulang
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
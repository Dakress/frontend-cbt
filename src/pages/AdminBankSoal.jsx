import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, Settings, Plus, Pencil, Eye } from 'lucide-react';
import { supabase } from '../supabase';
import AdminLayout from '../components/AdminLayout';
import Modal from '../components/Modal';
import { useDialog } from '../components/useDialog';

export default function AdminBankSoal() {
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useDialog();
  const [adminName] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    if (!storedUser) return 'Admin';
    return JSON.parse(storedUser).nama_lengkap || 'Admin';
  });
  const [daftarPaket, setDaftarPaket] = useState([]);
  const [paketAktif, setPaketAktif] = useState(null);
  const [daftarSoal, setDaftarSoal] = useState([]);
  
  const [namaPaketBaru, setNamaPaketBaru] = useState('');
  const [penjelasanBaru, setPenjelasanBaru] = useState('');
  const [linkVideoBaru, setLinkVideoBaru] = useState('');

  const [editVideoInput, setEditVideoInput] = useState('');
  const [isEditingVideo, setIsEditingVideo] = useState(false);
  const [showPreviewVideo, setShowPreviewVideo] = useState(false);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSoalId, setEditingSoalId] = useState(null);
  const [tipeSoalBaru, setTipeSoalBaru] = useState('pg');
  const [pertanyaanBaru, setPertanyaanBaru] = useState('');
  const [opsiA, setOpsiA] = useState('');
  const [opsiB, setOpsiB] = useState('');
  const [opsiC, setOpsiC] = useState('');
  const [opsiD, setOpsiD] = useState('');
  const [kunciJawabanBaru, setKunciJawabanBaru] = useState('A');

  const fetchSoal = useCallback(async (paketId) => {
    const { data, error } = await supabase
      .from('soal')
      .select('*')
      .eq('paket_id', paketId)
      .order('nomor_soal', { ascending: true });

    if (!error && data) {
      setDaftarSoal(data);
    }
  }, []);

  const fetchPaket = useCallback(async (currentPaketId = null) => {
    const { data, error } = await supabase.from('paket_soal').select('*').order('created_at', { ascending: false });
    if (!error && data) {
      setDaftarPaket(data);
      if (data.length > 0 && !currentPaketId) {
        setPaketAktif(data[0]);
        setEditVideoInput(data[0].link_video || '');
        fetchSoal(data[0].id);
      } else if (currentPaketId) {
        const updated = data.find(p => p.id === currentPaketId);
        if (updated) {
          setPaketAktif(updated);
          setEditVideoInput(updated.link_video || '');
        }
      }
    }
  }, [fetchSoal]);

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
      await fetchPaket();
    };
    init();
  }, [navigate, fetchPaket, showAlert]);

  const handlePilihPaket = (paket) => {
    setPaketAktif(paket);
    setEditVideoInput(paket.link_video || '');
    setIsEditingVideo(false);
    fetchSoal(paket.id);
  };

  const handleTambahPaket = async (e) => {
    e.preventDefault();
    if (!namaPaketBaru) return;

    const { error } = await supabase.from('paket_soal').insert([
      { nama_paket: namaPaketBaru, penjelasan: penjelasanBaru, link_video: linkVideoBaru }
    ]);

    if (!error) {
      setNamaPaketBaru('');
      setPenjelasanBaru('');
      setLinkVideoBaru('');
      fetchPaket();
    } else {
      showAlert({ type: 'error', message: 'Gagal menambahkan paket.' });
    }
  };

  const handleHapusPaket = async (id) => {
    const ok = await showConfirm({
      title: 'Hapus Paket Ujian',
      message: 'Yakin ingin menghapus paket ini beserta seluruh soal di dalamnya?',
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (ok) {
      await supabase.from('paket_soal').delete().eq('id', id);
      fetchPaket();
    }
  };

  const handleUpdateVideo = async (e) => {
    e.preventDefault();
    if (!paketAktif) return;

    const { data, error } = await supabase
      .from('paket_soal')
      .update({ link_video: editVideoInput.trim() })
      .eq('id', paketAktif.id)
      .select();

    if (error) {
      showAlert({ type: 'error', message: 'Gagal memperbarui video: ' + error.message });
      return;
    }

    if (!data || data.length === 0) {
      showAlert({
        type: 'warning',
        title: 'Perubahan Ditolak Database',
        message: 'Data tidak tersimpan (0 baris berubah). Periksa policy UPDATE (RLS) pada tabel paket_soal di Supabase.',
      });
      return;
    }

    showAlert({ type: 'success', message: 'Link video berhasil diperbarui!' });
    setIsEditingVideo(false);
    fetchPaket(paketAktif.id);
  };

  const getEmbedUrl = (url) => {
    if (!url) return '';
    if (url.endsWith('.mp4') || url.includes('elcrit.tech')) return url;
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      let videoId = '';
      if (url.includes('youtu.be/')) videoId = url.split('youtu.be/')[1]?.split('?')[0];
      else if (url.includes('watch?v=')) videoId = url.split('watch?v=')[1]?.split('&')[0];
      else if (url.includes('embed/')) return url;
      if (videoId) return `https://www.youtube.com/embed/${videoId}`;
    }
    if (url.includes('drive.google.com')) {
      let fileId = '';
      if (url.includes('/file/d/')) fileId = url.split('/file/d/')[1]?.split('/')[0];
      else if (url.includes('id=')) fileId = url.split('id=')[1]?.split('&')[0];
      if (fileId) return `https://drive.google.com/file/d/${fileId}/preview`;
    }
    return url;
  };

  const handleBukaModalTambahSoal = (tipe) => {
    setEditingSoalId(null);
    setTipeSoalBaru(tipe);
    setPertanyaanBaru('');
    setOpsiA('');
    setOpsiB('');
    setOpsiC('');
    setOpsiD('');
    setKunciJawabanBaru('A');
    setModalOpen(true);
  };

  const handleBukaModalEditSoal = (soal) => {
    setEditingSoalId(soal.id);
    setTipeSoalBaru(soal.tipe_soal === 'uraian' ? 'uraian' : 'pg');
    setPertanyaanBaru(soal.pertanyaan || '');
    setOpsiA(soal.opsi_a || '');
    setOpsiB(soal.opsi_b || '');
    setOpsiC(soal.opsi_c || '');
    setOpsiD(soal.opsi_d || '');
    setKunciJawabanBaru(soal.kunci_jawaban ? String(soal.kunci_jawaban).toUpperCase() : 'A');
    setModalOpen(true);
  };

  const handleSimpanSoal = async (e) => {
    e.preventDefault();
    if (!paketAktif || !pertanyaanBaru) return;

    const payloadSoal = {
      tipe_soal: tipeSoalBaru,
      pertanyaan: pertanyaanBaru,
      opsi_a: tipeSoalBaru === 'pg' ? opsiA : null,
      opsi_b: tipeSoalBaru === 'pg' ? opsiB : null,
      opsi_c: tipeSoalBaru === 'pg' ? opsiC : null,
      opsi_d: tipeSoalBaru === 'pg' ? opsiD : null,
      kunci_jawaban: tipeSoalBaru === 'pg' ? kunciJawabanBaru : null,
    };

    let error;
    if (editingSoalId) {
      const res = await supabase.from('soal').update(payloadSoal).eq('id', editingSoalId);
      error = res.error;
    } else {
      const nomorBaru = daftarSoal.reduce((max, s) => Math.max(max, s.nomor_soal || 0), 0) + 1;
      const res = await supabase.from('soal').insert([
        {
          paket_id: paketAktif.id,
          nomor_soal: nomorBaru,
          ...payloadSoal,
        }
      ]);
      error = res.error;
    }

    if (!error) {
      setModalOpen(false);
      setEditingSoalId(null);
      setPertanyaanBaru('');
      setOpsiA('');
      setOpsiB('');
      setOpsiC('');
      setOpsiD('');
      setKunciJawabanBaru('A');
      fetchSoal(paketAktif.id);
    } else {
      showAlert({ type: 'error', message: 'Gagal menyimpan soal.' });
    }
  };

  const handleHapusSoal = async (id) => {
    const ok = await showConfirm({
      title: 'Hapus Soal',
      message: 'Yakin ingin menghapus soal ini?',
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (ok) {
      await supabase.from('soal').delete().eq('id', id);
      fetchSoal(paketAktif.id);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user_cbt');
    navigate('/');
  };

  return (
    <AdminLayout
      title="Manajemen Bank Soal & Paket"
      subtitle="Kelola paket ujian, tautan video stimulus, dan daftar butir soal"
      adminName={adminName}
      activeMenu="bank-soal"
      onLogout={handleLogout}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 min-w-0 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 h-fit space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Daftar Paket Ujian</h2>
          
          <div className="space-y-2">
            {daftarPaket.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada paket soal.</p>
            ) : (
              daftarPaket.map((paket) => (
                <div 
                  key={paket.id} 
                  className={`p-3 rounded-lg border flex justify-between items-center transition cursor-pointer ${paketAktif?.id === paket.id ? 'bg-[#EDE7F6] border-[#5E35B1]' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'}`}
                >
                  <span onClick={() => handlePilihPaket(paket)} className="font-semibold text-xs text-slate-800 flex-1 py-1">{paket.nama_paket}</span>
                  <button
                    onClick={() => handleHapusPaket(paket.id)}
                    aria-label={`Hapus paket ${paket.nama_paket}`}
                    className="text-[#DC2626] hover:bg-red-50 p-2 rounded-lg transition min-w-[36px] min-h-[36px] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleTambahPaket} className="pt-4 border-t border-slate-200 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-[#5E35B1]" strokeWidth={2} />
              <span>Tambah Paket Baru</span>
            </h3>
            <input 
              type="text" 
              required
              value={namaPaketBaru}
              onChange={(e) => setNamaPaketBaru(e.target.value)}
              placeholder="Nama Paket (cth: Paket C)" 
              className="w-full p-2.5 border border-slate-200 rounded-lg text-base sm:text-xs outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
            <input 
              type="text" 
              value={penjelasanBaru}
              onChange={(e) => setPenjelasanBaru(e.target.value)}
              placeholder="Penjelasan Singkat Paket" 
              className="w-full p-2.5 border border-slate-200 rounded-lg text-base sm:text-xs outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
            <input 
              type="text" 
              value={linkVideoBaru}
              onChange={(e) => setLinkVideoBaru(e.target.value)}
              placeholder="Link Video Google Drive / Embed" 
              className="w-full p-2.5 border border-slate-200 rounded-lg text-base sm:text-xs outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
            <button type="submit" className="w-full min-h-[44px] bg-[#5E35B1] hover:bg-[#4527A0] text-white py-2 rounded-lg text-xs font-semibold transition">
              Simpan Paket
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 min-w-0 space-y-6">
          {paketAktif ? (
            <>
              <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Kelola Paket: {paketAktif.nama_paket}</h2>
                    <p className="text-xs text-slate-500">{paketAktif.penjelasan || 'Atur video analisis dan soal ujian'}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {paketAktif.link_video && (
                      <button 
                        type="button"
                        onClick={() => setShowPreviewVideo(!showPreviewVideo)}
                        className="min-h-[40px] text-xs bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg font-semibold hover:bg-slate-200 transition flex items-center justify-center gap-1.5"
                      >
                        <Eye className="w-4 h-4" strokeWidth={1.75} />
                        <span>{showPreviewVideo ? 'Tutup Pratinjau' : 'Pratinjau Video'}</span>
                      </button>
                    )}
                    <button 
                      onClick={() => setIsEditingVideo(!isEditingVideo)}
                      className="min-h-[40px] text-xs bg-[#EDE7F6] text-[#5E35B1] px-3.5 py-2 rounded-lg font-semibold hover:bg-purple-200 transition flex items-center justify-center gap-1.5"
                    >
                      <Settings className="w-4 h-4" strokeWidth={1.75} />
                      <span>{isEditingVideo ? 'Tutup Edit Video' : 'Ubah Link Video'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-2">
                  <p className="font-semibold text-slate-700">Link Video Saat Ini:</p>
                  <p className="font-mono text-slate-500 truncate">{paketAktif.link_video || 'Belum ada link video yang diatur.'}</p>
                  
                  {showPreviewVideo && paketAktif.link_video && (
                    <div className="aspect-video w-full bg-black rounded-lg overflow-hidden mt-2">
                      <iframe
                        src={getEmbedUrl(paketAktif.link_video)}
                        title="Pratinjau Video Paket"
                        className="w-full h-full border-0"
                        allowFullScreen
                      />
                    </div>
                  )}

                  {isEditingVideo && (
                    <form onSubmit={handleUpdateVideo} className="pt-2 flex flex-col sm:flex-row gap-2">
                      <input 
                        type="text" 
                        required
                        value={editVideoInput}
                        onChange={(e) => setEditVideoInput(e.target.value)}
                        placeholder="Masukkan link video Google Drive / embed baru..."
                        className="flex-1 p-2.5 border border-slate-200 rounded-lg text-base sm:text-xs outline-none focus:ring-2 focus:ring-[#5E35B1]"
                      />
                      <button type="submit" className="min-h-[40px] bg-[#5E35B1] hover:bg-[#4527A0] text-white px-4 py-2 rounded-lg font-semibold text-xs">Simpan</button>
                    </form>
                  )}
                </div>
              </div>

              <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4 pb-3 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-900">Daftar Soal dalam Paket Ini</h3>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleBukaModalTambahSoal('pg')} 
                      className="min-h-[40px] bg-[#5E35B1] hover:bg-[#4527A0] text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>PG</span>
                    </button>
                    <button 
                      onClick={() => handleBukaModalTambahSoal('uraian')} 
                      className="min-h-[40px] bg-[#5E35B1] hover:bg-[#4527A0] text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Uraian</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 mt-4">
                  {daftarSoal.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">Belum ada soal pada paket ini. Silakan tambahkan soal.</p>
                  ) : (
                    daftarSoal.map((soal, idx) => (
                      <div key={soal.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold bg-[#EDE7F6] text-[#5E35B1] px-2 py-0.5 rounded uppercase">
                              {soal.tipe_soal}
                            </span>
                            {soal.tipe_soal === 'pg' && soal.kunci_jawaban && (
                              <span className="text-[11px] font-semibold bg-[#ECFDF5] text-[#059669] px-2 py-0.5 rounded">
                                Kunci: {soal.kunci_jawaban.toUpperCase()}
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-slate-900 mt-2 leading-relaxed">
                            {idx + 1}. {soal.pertanyaan}
                          </p>
                          {soal.tipe_soal === 'pg' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 text-xs text-slate-600">
                              <p>A. {soal.opsi_a}</p>
                              <p>B. {soal.opsi_b}</p>
                              <p>C. {soal.opsi_c}</p>
                              <p>D. {soal.opsi_d}</p>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleBukaModalEditSoal(soal)}
                            aria-label={`Edit soal ${idx + 1}`}
                            className="p-2 bg-[#FFFBEB] text-[#D97706] rounded-lg hover:bg-amber-100 transition min-w-[40px] min-h-[40px] flex items-center justify-center"
                          >
                            <Pencil className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <button
                            onClick={() => handleHapusSoal(soal.id)}
                            aria-label={`Hapus soal ${idx + 1}`}
                            className="p-2 bg-[#FEF2F2] text-[#DC2626] rounded-lg hover:bg-red-100 transition min-w-[40px] min-h-[40px] flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400 text-center py-12 bg-white rounded-xl border border-slate-200">Pilih paket di sebelah kiri terlebih dahulu.</p>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
        title={`${editingSoalId ? 'Edit' : 'Tambah'} Soal ${tipeSoalBaru === 'pg' ? 'Pilihan Ganda' : 'Uraian'}`}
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
              form="form-bank-soal"
              className="min-h-[48px] px-4 py-2 bg-[#5E35B1] hover:bg-[#4527A0] text-white rounded-xl text-sm font-semibold transition"
            >
              Simpan Soal
            </button>
          </div>
        }
      >
        <form id="form-bank-soal" onSubmit={handleSimpanSoal} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Pertanyaan Soal</label>
            <textarea 
              rows="4"
              required
              value={pertanyaanBaru}
              onChange={(e) => setPertanyaanBaru(e.target.value)}
              placeholder="Tuliskan pertanyaan analisis..."
              className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1]"
            ></textarea>
          </div>

          {tipeSoalBaru === 'pg' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" required value={opsiA} onChange={(e) => setOpsiA(e.target.value)} placeholder="Opsi A" className="p-3 border border-slate-200 rounded-xl text-base sm:text-sm" />
                <input type="text" required value={opsiB} onChange={(e) => setOpsiB(e.target.value)} placeholder="Opsi B" className="p-3 border border-slate-200 rounded-xl text-base sm:text-sm" />
                <input type="text" required value={opsiC} onChange={(e) => setOpsiC(e.target.value)} placeholder="Opsi C" className="p-3 border border-slate-200 rounded-xl text-base sm:text-sm" />
                <input type="text" required value={opsiD} onChange={(e) => setOpsiD(e.target.value)} placeholder="Opsi D" className="p-3 border border-slate-200 rounded-xl text-base sm:text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Kunci Jawaban</label>
                <select
                  value={kunciJawabanBaru}
                  onChange={(e) => setKunciJawabanBaru(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1] bg-white"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
            </div>
          )}
        </form>
      </Modal>
    </AdminLayout>
  );
}
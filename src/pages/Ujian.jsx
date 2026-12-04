import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Video,
  Maximize2,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  X,
  AlertTriangle,
  ShieldAlert,
  Clock,
  Flag,
  ChevronDown,
} from 'lucide-react';
import { supabase } from '../supabase';
import Modal from '../components/Modal';
import { useDialog } from '../components/useDialog';

export default function Ujian() {
  const navigate = useNavigate();
  const { showAlert } = useDialog();
  const [user] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    return storedUser ? JSON.parse(storedUser) : { nama_lengkap: 'Peserta Ujian', nim_username: '' };
  });
  const [sesiAktif] = useState(() => {
    const storedSesi = localStorage.getItem('sesi_ujian_aktif');
    return storedSesi ? JSON.parse(storedSesi) : null;
  });

  const jawabanStorageKey = sesiAktif ? `ujian_jawaban_${sesiAktif.id || sesiAktif.paket_id}_${user.id || 'anon'}` : null;
  const raguStorageKey = sesiAktif ? `ujian_ragu_${sesiAktif.id || sesiAktif.paket_id}_${user.id || 'anon'}` : null;
  const endTimeStorageKey = sesiAktif ? `ujian_end_${sesiAktif.id || sesiAktif.paket_id}_${user.id || 'anon'}` : null;

  const [daftarSoal, setDaftarSoal] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  const [jawaban, setJawaban] = useState(() => {
    if (!jawabanStorageKey) return {};
    try {
      const saved = localStorage.getItem(jawabanStorageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [raguRagu, setRaguRagu] = useState(() => {
    if (!raguStorageKey) return {};
    try {
      const saved = localStorage.getItem(raguStorageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [sisaWaktu, setSisaWaktu] = useState(() => {
    const durasiDetik = (sesiAktif?.durasi_menit || 60) * 60;
    if (!endTimeStorageKey) return durasiDetik;
    const savedEnd = localStorage.getItem(endTimeStorageKey);
    if (savedEnd) {
      return Math.max(0, Math.floor((Number(savedEnd) - Date.now()) / 1000));
    }
    localStorage.setItem(endTimeStorageKey, String(Date.now() + durasiDetik * 1000));
    return durasiDetik;
  });
  const [loading, setLoading] = useState(true);
  const [modalKonfirmasi, setModalKonfirmasi] = useState(false);
  const [peringatanKeluar, setPeringatanKeluar] = useState(false);
  const [jumlahPeringatan, setJumlahPeringatan] = useState(0);
  const [isZoomVideo, setIsZoomVideo] = useState(false);
  const [petunjukTerbuka, setPetunjukTerbuka] = useState(false);
  const [videoTerlipat, setVideoTerlipat] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement));

  const sesiAktifRef = useRef(sesiAktif);
  const daftarSoalRef = useRef([]);
  const jawabanRef = useRef(jawaban);
  const userRef = useRef(user);
  const isBlockingRef = useRef(false);
  const isSubmittingRef = useRef(false);

  const simpanHasilKeDatabaseDirect = useCallback(async (noticeOptions = null) => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    const activeSesi = sesiAktifRef.current;
    const activeUser = userRef.current;
    const activeSoal = daftarSoalRef.current;
    const activeJawaban = jawabanRef.current;

    if (!activeSesi) {
      await showAlert({ type: 'error', message: 'Sesi ujian tidak ditemukan!' });
      isSubmittingRef.current = false;
      return;
    }

    try {
      const dataJawabanPg = {};
      const dataJawabanUraian = {};
      let jumlahBenarPg = 0;

      activeSoal.forEach((soal) => {
        const jawabPeserta = activeJawaban[soal.id];
        
        if (jawabPeserta !== undefined && jawabPeserta !== '') {
          if (soal.tipe_soal === 'pg' || soal.tipe_soal === 'PG') {
            const formatJawab = String(jawabPeserta).trim().toLowerCase();
            dataJawabanPg[soal.id] = formatJawab;

            const kunciDB = soal.kunci_jawaban ? String(soal.kunci_jawaban).trim().toLowerCase() : '';
            if (formatJawab === kunciDB) {
              jumlahBenarPg += 1;
            }
          } else if (soal.tipe_soal === 'uraian') {
            dataJawabanUraian[soal.id] = jawabPeserta;
          }
        }
      });

      const waktuSelesaiStr = new Date().toISOString();

      const payload = {
        paket_id: activeSesi.paket_id,
        nilai_pg: jumlahBenarPg,
        nilai_uraian: 0,
        total_nilai: jumlahBenarPg,
        jawaban_pg: dataJawabanPg,
        jawaban_uraian: JSON.stringify(dataJawabanUraian),
        status: 'Menunggu',
        waktu_selesai: waktuSelesaiStr
      };

      if (activeSesi.id) payload.sesi_id = activeSesi.id;
      if (activeUser && activeUser.id) payload.user_id = activeUser.id;

      const { error } = await supabase.from('hasil_ujian').insert([payload]);

      if (error) {
        console.error('Error Supabase detail:', error);
        await showAlert({ type: 'error', message: `Gagal menyerahkan ujian: ${error.message}` });
        isSubmittingRef.current = false;
        return;
      }

      if (activeUser && activeUser.id) {
        await supabase
          .from('users')
          .update({ status_aktivitas: 'selesai' })
          .eq('id', activeUser.id);
      }

      const sekarang = new Date();
      const tgl = String(sekarang.getDate()).padStart(2, '0');
      const bln = String(sekarang.getMonth() + 1).padStart(2, '0');
      const thn = sekarang.getFullYear();
      const jam = String(sekarang.getHours()).padStart(2, '0');
      const menit = String(sekarang.getMinutes()).padStart(2, '0');
      const waktuFormatted = `${tgl}-${bln}-${thn} pukul ${jam}.${menit} WIB`;

      const dataSelesai = {
        nama_paket: activeSesi?.paket_soal?.nama_paket || activeSesi?.nama_paket || 'Paket Ujian',
        nama_lengkap: activeUser.nama_lengkap || 'Peserta Ujian',
        nim_username: activeUser.nim_username || '-',
        waktu_selesai: waktuFormatted
      };
      localStorage.setItem('ringkasan_selesai_ujian', JSON.stringify(dataSelesai));

      if (jawabanStorageKey) localStorage.removeItem(jawabanStorageKey);
      if (raguStorageKey) localStorage.removeItem(raguStorageKey);
      if (endTimeStorageKey) localStorage.removeItem(endTimeStorageKey);
      localStorage.removeItem('sesi_ujian_aktif');
      setModalKonfirmasi(false);

      if (noticeOptions) {
        await showAlert(noticeOptions);
      }
      navigate('/peserta/selesai-ujian');

    } catch (err) {
      console.error('Unexpected error:', err);
      await showAlert({ type: 'error', message: 'Terjadi kesalahan sistem saat menyerahkan ujian.' });
      isSubmittingRef.current = false;
    }
  }, [endTimeStorageKey, jawabanStorageKey, raguStorageKey, navigate, showAlert]);

  useEffect(() => {
    if (!sesiAktif) {
      navigate('/peserta/dashboard');
      return;
    }

    const initUjian = async () => {
      if (user?.id) {
        await supabase
          .from('users')
          .update({ status_aktivitas: 'proses' })
          .eq('id', user.id);
      }

      const { data, error } = await supabase
        .from('soal')
        .select('*')
        .eq('paket_id', sesiAktif.paket_id)
        .order('nomor_soal', { ascending: true });

      if (!error && data) {
        setDaftarSoal(data);
        daftarSoalRef.current = data;
      }
      setLoading(false);
    };

    initUjian();

    const isDesktop = () => window.innerWidth >= 1024;

    const requestLockFullscreen = () => {
      if (isDesktop() && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    };

    requestLockFullscreen();

    const catatPelanggaran = (alasan) => {
      if (isBlockingRef.current || isSubmittingRef.current) return;
      isBlockingRef.current = true;

      setJumlahPeringatan(prev => {
        const nextCount = prev + 1;
        if (nextCount >= 3) {
          setPeringatanKeluar(false);
          simpanHasilKeDatabaseDirect({
            type: 'error',
            title: 'Ujian Diserahkan Otomatis',
            message: `Peringatan Keras! Anda terdeteksi melakukan pelanggaran (${alasan}) sebanyak 3 kali. Jawaban Anda telah disimpan otomatis oleh sistem.`,
          });
        } else {
          setPeringatanKeluar(true);
        }
        return nextCount;
      });
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        catatPelanggaran('pindah tab / minimize');
      }
    };

    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (isDesktop() && !active) {
        catatPelanggaran('keluar dari mode layar penuh / split screen');
      }
    };

    // Penahan tombol Back di HP agar peserta tidak keluar tidak sengaja
    window.history.pushState(null, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
    };

    const handleResize = () => {
      if (isDesktop()) {
        const isSplit = window.innerWidth < window.screen.width * 0.95 || window.innerHeight < window.screen.height * 0.95;
        if (isSplit && !document.fullscreenElement) {
          catatPelanggaran('membagi layar / split screen');
        }
      } else {
        // Di HP/Tablet, hanya cek penyempitan lebar (abaikan tinggi agar keyboard virtual tidak dianggap pelanggaran)
        if (window.innerWidth < window.screen.width * 0.8) {
          catatPelanggaran('membagi layar / split screen');
        }
      }
    };

    const handleContextMenu = (e) => e.preventDefault();
    const handleKeyDown = (e) => {
      if (
        e.key === 'F12' ||
        e.key === 'Escape' ||
        (e.ctrlKey && (e.key === 'c' || e.key === 'v' || e.key === 'u' || e.key === 't' || e.key === 'w' || e.key === 'r' || e.key === 'n')) ||
        e.altKey ||
        e.metaKey
      ) {
        e.preventDefault();
        catatPelanggaran('menekan tombol pintasan dilarang');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('resize', handleResize);
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [navigate, sesiAktif, user?.id, simpanHasilKeDatabaseDirect]);

  useEffect(() => {
    daftarSoalRef.current = daftarSoal;
  }, [daftarSoal]);

  useEffect(() => {
    jawabanRef.current = jawaban;
    if (jawabanStorageKey) {
      localStorage.setItem(jawabanStorageKey, JSON.stringify(jawaban));
    }
  }, [jawaban, jawabanStorageKey]);

  useEffect(() => {
    if (raguStorageKey) {
      localStorage.setItem(raguStorageKey, JSON.stringify(raguRagu));
    }
  }, [raguRagu, raguStorageKey]);

  const toggleRaguRagu = (soalId) => {
    setRaguRagu(prev => ({ ...prev, [soalId]: !prev[soalId] }));
  };

  const hitungJumlahKata = (teks) => {
    if (!teks || !teks.trim()) return 0;
    return teks.trim().split(/\s+/).length;
  };

  useEffect(() => {
    if (loading) return;
    if (sisaWaktu <= 0) {
      const timeoutId = setTimeout(() => {
        simpanHasilKeDatabaseDirect({
          type: 'warning',
          title: 'Waktu Ujian Habis',
          message: 'Waktu ujian telah habis! Jawaban Anda telah disimpan otomatis oleh sistem.',
        });
      }, 0);
      return () => clearTimeout(timeoutId);
    }
    const timer = setInterval(() => {
      setSisaWaktu(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, sisaWaktu, simpanHasilKeDatabaseDirect]);

  const formatWaktu = (detik) => {
    const m = Math.floor(detik / 60);
    const s = detik % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const getEmbedUrl = (url) => {
    if (!url) return "https://elcrit.tech/film_tes.mp4";
    if (url.endsWith('.mp4') || url.includes('elcrit.tech')) return url;
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      let videoId = '';
      if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1]?.split('?')[0];
      } else if (url.includes('watch?v=')) {
        videoId = url.split('watch?v=')[1]?.split('&')[0];
      } else if (url.includes('embed/')) {
        return url;
      }
      if (videoId) return `https://www.youtube.com/embed/${videoId}`;
    }
    if (url.includes('drive.google.com')) {
      let fileId = '';
      if (url.includes('/file/d/')) {
        fileId = url.split('/file/d/')[1]?.split('/')[0];
      } else if (url.includes('id=')) {
        fileId = url.split('id=')[1]?.split('&')[0];
      }
      if (fileId) return `https://drive.google.com/file/d/${fileId}/preview`;
    }
    return url;
  };

  const isMp4Video = (url) => {
    const finalUrl = getEmbedUrl(url);
    return finalUrl.endsWith('.mp4') || finalUrl.includes('elcrit.tech');
  };

  const handlePilihJawaban = (soalId, val) => {
    setJawaban(prev => ({ ...prev, [soalId]: val }));
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-xs text-slate-500">Memuat lembar ujian...</div>;
  }

  const soalAktif = daftarSoal[currentIndex];
  const isSoalTerakhir = currentIndex === daftarSoal.length - 1;
  const rawVideoUrl = sesiAktif?.paket_soal?.link_video || "https://elcrit.tech/film_tes.mp4";
  const isWaktuMenipis = sisaWaktu > 0 && sisaWaktu < 300;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col select-none relative">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 bg-[#5E35B1] text-white px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex justify-between items-center gap-2 border-b border-white/10">
        <div className="flex items-center space-x-2 min-w-0">
          <GraduationCap className="h-6 w-6 sm:h-7 sm:w-7 text-white shrink-0" strokeWidth={1.75} />
          <div className="min-w-0">
            <span className="font-bold tracking-wider text-sm sm:text-lg text-white block leading-tight">ELCRIT</span>
            <span className="hidden sm:block text-[11px] text-purple-200 truncate max-w-[240px]">
              {sesiAktif?.paket_soal?.nama_paket || sesiAktif?.nama_sesi || 'Ujian'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className={`px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-xl border text-center ${isWaktuMenipis ? 'bg-[#FFFBEB] border-amber-300 text-[#D97706]' : 'bg-white/10 border-white/10 text-white'}`}>
            <p className={`hidden sm:flex text-[10px] font-medium items-center justify-center gap-1 ${isWaktuMenipis ? 'text-[#D97706]' : 'text-purple-200'}`}>
              <Clock className="w-3 h-3" strokeWidth={2} />
              <span>Sisa Waktu</span>
            </p>
            <p className="text-xs sm:text-base font-mono font-bold tabular-nums flex items-center gap-1 justify-center">
              <Clock className="w-3.5 h-3.5 sm:hidden" strokeWidth={2} />
              <span>{formatWaktu(sisaWaktu)}</span>
            </p>
          </div>

          <div className="hidden md:flex items-center space-x-2.5 bg-white/10 px-3.5 py-1.5 rounded-full border border-white/10">
            <div className="w-7 h-7 rounded-full bg-white text-[#5E35B1] flex items-center justify-center font-bold text-xs">
              {user.nama_lengkap ? user.nama_lengkap.substring(0, 2).toUpperCase() : 'BU'}
            </div>
            <div>
              <p className="text-xs font-bold text-white leading-tight">{user.nama_lengkap}</p>
              <p className="text-[10px] text-purple-200">ID: {user.nim_username}</p>
            </div>
          </div>

          <button 
            onClick={() => setModalKonfirmasi(true)}
            className="min-h-[40px] sm:min-h-[44px] bg-[#DC2626] hover:bg-red-700 active:scale-[0.98] text-white px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all"
          >
            <span className="sm:hidden">Selesai</span>
            <span className="hidden sm:inline">Selesai Ujian</span>
          </button>
        </div>
      </header>

      {!isFullscreen && (
        <div className="bg-[#EDE7F6] border-b border-purple-200 px-4 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-[#5E35B1] font-medium">Gunakan layar penuh agar tidak terganggu tombol browser.</span>
          <button
            type="button"
            onClick={() => {
              if (document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(() => {});
              }
              if (window.screen?.orientation?.lock) {
                window.screen.orientation.lock('portrait').catch(() => {});
              }
            }}
            className="shrink-0 bg-[#5E35B1] hover:bg-[#4527A0] text-white px-3 py-1.5 rounded-lg text-[11px] font-semibold transition"
          >
            Layar Penuh
          </button>
        </div>
      )}

      <main className="flex-1 p-3 sm:p-6 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        {/* KOLOM KIRI: VIDEO (Sticky lebar penuh ala YouTube di HP) & PETUNJUK PENGERJAAN */}
        <div className="contents lg:block lg:col-span-5 lg:sticky lg:top-24 lg:self-start lg:space-y-4">
          <div className="sticky top-[57px] z-20 lg:static -mx-3 sm:mx-0 bg-white px-3 py-2.5 sm:p-5 rounded-none sm:rounded-2xl border-y sm:border border-slate-200 shadow-sm lg:shadow-none space-y-2.5 sm:space-y-3">
            <div className="flex justify-between items-center gap-2">
              <p className="text-xs font-bold text-slate-800 flex items-center space-x-1.5 min-w-0">
                <Video className="w-4 h-4 text-[#5E35B1] shrink-0" strokeWidth={1.75} />
                <span className="truncate">Video Stimulus</span>
              </p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setVideoTerlipat(!videoTerlipat)}
                  className="lg:hidden min-h-[34px] text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-1 rounded-lg transition inline-flex items-center gap-1"
                >
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${videoTerlipat ? '' : 'rotate-180'}`} strokeWidth={2} />
                  <span>{videoTerlipat ? 'Tampilkan' : 'Lipat'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsZoomVideo(true)}
                  className="min-h-[34px] sm:min-h-[36px] text-xs bg-[#EDE7F6] hover:bg-purple-200 text-[#5E35B1] font-semibold px-2.5 sm:px-3 py-1.5 rounded-lg transition inline-flex items-center gap-1.5"
                >
                  <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Perbesar Video</span>
                  <span className="sm:hidden">Perbesar</span>
                </button>
              </div>
            </div>

            <div className={`-mx-3 sm:mx-0 h-[280px] sm:h-auto sm:aspect-video w-[calc(100%+1.5rem)] sm:w-full bg-black rounded-none sm:rounded-xl overflow-hidden items-center justify-center ${videoTerlipat ? 'hidden lg:flex' : 'flex'}`}>
              {isMp4Video(rawVideoUrl) ? (
                <video 
                  controls 
                  controlsList="nodownload nofullscreen"
                  disablePictureInPicture
                  playsInline
                  className="w-full h-full object-contain"
                  src={getEmbedUrl(rawVideoUrl)}
                >
                  Browser Anda tidak mendukung pemutaran video HTML5.
                </video>
              ) : (
                <iframe 
                  src={getEmbedUrl(rawVideoUrl)} 
                  title="Video Penelitian" 
                  className="w-full h-full border-0" 
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
                ></iframe>
              )}
            </div>
          </div>

          {/* BOX PETUNJUK PENGERJAAN (Collapsible di mobile, selalu terbuka di desktop) */}
          <div className="bg-[#FFFBEB] border border-amber-200 rounded-2xl p-4 sm:p-5 text-xs text-amber-950">
            <button
              type="button"
              onClick={() => setPetunjukTerbuka(!petunjukTerbuka)}
              className="w-full flex items-center justify-between lg:cursor-default"
            >
              <span className="font-bold text-amber-900 flex items-center gap-2 text-xs uppercase tracking-wide">
                <ClipboardList className="w-4 h-4 text-[#D97706]" strokeWidth={1.75} />
                <span>PETUNJUK PENGERJAAN</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-amber-800 lg:hidden transition-transform duration-200 ${petunjukTerbuka ? 'rotate-180' : ''}`}
                strokeWidth={2}
              />
            </button>
            <ol className={`list-decimal list-inside space-y-1.5 leading-relaxed font-medium text-amber-900/90 mt-2.5 ${petunjukTerbuka ? 'block' : 'hidden lg:block'}`}>
              <li>
                Tonton cuplikan film secara saksama pada menit yang relevan dengan pertanyaan sebelum menjawab pertanyaan.
              </li>
              <li>
                Untuk soal <strong>Multiple Choice (MC)</strong>: klik huruf jawaban yang paling tepat.
              </li>
              <li>
                Untuk soal <strong>Open-Ended (OE)</strong>: ketik argumen Anda dalam rentang 100 – 150 kata dalam kotak yang disediakan.
              </li>
              <li>
                Tidak ada jawaban benar atau salah mutlak. Yang dinilai adalah kualitas argumen dan proses berpikirmu.
              </li>
              <li>
                Cantumkan bukti spesifik dari film (dialog, ekspresi, komposisi visual, atau bahkan timestamp -menit,detik) untuk mendukung argumenmu.
              </li>
            </ol>
          </div>
        </div>

        {/* KOLOM KANAN: SOAL & NAVIGASI */}
        <div className="lg:col-span-7 space-y-6">
          {daftarSoal.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl text-center text-slate-400 text-xs border border-slate-200">
              Belum ada soal pada paket ini.
            </div>
          ) : (
            <div key={soalAktif?.id} className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-5 animate-fade-up">
              <div className="flex flex-wrap justify-between items-center gap-2 pb-3 border-b border-slate-200">
                <span className="text-xs font-bold bg-[#EDE7F6] text-[#5E35B1] px-3 py-1 rounded-lg uppercase tabular-nums">
                  Soal No. {currentIndex + 1} / {daftarSoal.length} ({soalAktif?.tipe_soal})
                </span>
                <button
                  type="button"
                  onClick={() => toggleRaguRagu(soalAktif.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                    raguRagu[soalAktif?.id]
                      ? 'bg-[#FFFBEB] border-amber-400 text-[#D97706]'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>{raguRagu[soalAktif?.id] ? 'Ditandai Ragu' : 'Tandai Ragu-ragu'}</span>
                </button>
              </div>

              <div className="space-y-4">
                <h2 className="text-[15px] sm:text-base font-semibold text-slate-900 leading-[1.65] whitespace-pre-line">
                  {soalAktif?.pertanyaan}
                </h2>

                {soalAktif?.tipe_soal === 'pg' && (
                  <div className="space-y-2.5 pt-1">
                    {['A', 'B', 'C', 'D'].map((opt) => {
                      const teksOpsi = soalAktif[`opsi_${opt.toLowerCase()}`];
                      if (!teksOpsi) return null;
                      const isSelected = jawaban[soalAktif.id] === opt;
                      return (
                        <button
                          type="button"
                          key={opt}
                          onClick={() => handlePilihJawaban(soalAktif.id, opt)}
                          className={`w-full min-h-[48px] text-left flex items-center space-x-3 p-3.5 rounded-xl border cursor-pointer transition ${isSelected ? 'bg-[#EDE7F6] border-[#5E35B1] text-[#5E35B1] font-semibold' : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800'}`}
                        >
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${isSelected ? 'bg-[#5E35B1] text-white' : 'bg-slate-200 text-slate-700'}`}>{opt}</span>
                          <span className="text-[15px] sm:text-sm leading-relaxed">{teksOpsi}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {soalAktif?.tipe_soal === 'uraian' && (() => {
                  const jumlahKata = hitungJumlahKata(jawaban[soalAktif.id] || '');
                  const dalamRentang = jumlahKata >= 100 && jumlahKata <= 150;
                  return (
                    <div className="pt-1 space-y-2">
                      <textarea 
                        rows="6"
                        value={jawaban[soalAktif.id] || ''}
                        onChange={(e) => handlePilihJawaban(soalAktif.id, e.target.value)}
                        placeholder="Tuliskan jawaban analisis Anda di sini..."
                        className="w-full p-3.5 border border-slate-200 rounded-xl text-base sm:text-sm leading-relaxed outline-none focus:ring-2 focus:ring-[#5E35B1]"
                      ></textarea>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Panduan panjang argumen: 100 – 150 kata</span>
                        <span className={`font-semibold tabular-nums px-2.5 py-0.5 rounded-md ${
                          dalamRentang
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : jumlahKata > 150
                            ? 'bg-[#FFFBEB] text-[#D97706]'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {jumlahKata} kata
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="flex justify-between items-center gap-3 pt-4 border-t border-slate-200">
                <button 
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex(currentIndex - 1)}
                  className="min-h-[44px] px-4 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={2} />
                  <span>Sebelumnya</span>
                </button>

                {isSoalTerakhir ? (
                  <button 
                    onClick={() => setModalKonfirmasi(true)}
                    className="min-h-[44px] px-6 py-2 bg-[#059669] hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition"
                  >
                    Selesai Ujian
                  </button>
                ) : (
                  <button 
                    onClick={() => setCurrentIndex(currentIndex + 1)}
                    className="min-h-[44px] px-5 py-2 bg-[#5E35B1] hover:bg-[#4527A0] text-white rounded-xl text-xs font-semibold transition inline-flex items-center gap-1"
                  >
                    <span>Selanjutnya</span>
                    <ChevronRight className="w-4 h-4" strokeWidth={2} />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <p className="text-xs font-bold text-slate-800">Navigasi Nomor Soal:</p>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#059669]"></span>Terjawab</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#D97706]"></span>Ragu</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-slate-200"></span>Belum</span>
              </div>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
              {daftarSoal.map((soal, idx) => {
                const isTerjawab = jawaban[soal.id] && jawaban[soal.id].trim() !== '';
                const isRagu = Boolean(raguRagu[soal.id]);
                const isAktif = currentIndex === idx;

                let styleKelas = "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200";
                
                if (isAktif) {
                  styleKelas = "bg-[#5E35B1] text-white border-[#5E35B1] ring-2 ring-purple-300 font-bold";
                } else if (isRagu) {
                  styleKelas = "bg-[#D97706] text-white border-amber-600 font-bold";
                } else if (isTerjawab) {
                  styleKelas = "bg-[#059669] text-white border-emerald-600 font-bold";
                }

                return (
                  <button
                    key={soal.id}
                    onClick={() => setCurrentIndex(idx)}
                    className={`min-h-[44px] w-full rounded-xl border text-xs tabular-nums transition flex items-center justify-center ${styleKelas}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* POPUP MODAL / OVERLAY ZOOM VIDEO */}
      {isZoomVideo && (
        <div className="fixed inset-0 z-50 bg-slate-900/90 flex flex-col items-center justify-center p-0 sm:p-6 animate-fade-in">
          <div className="w-full max-w-5xl bg-slate-900 rounded-none sm:rounded-2xl overflow-hidden border-y sm:border border-slate-700 flex flex-col animate-scale-in">
            <div className="p-3.5 sm:p-4 bg-slate-800 flex justify-between items-center gap-3 border-b border-slate-700">
              <span className="text-white text-xs font-bold truncate">Video Stimulus</span>
              <button
                onClick={() => setIsZoomVideo(false)}
                className="min-h-[40px] shrink-0 bg-[#DC2626] hover:bg-red-700 text-white px-4 py-1.5 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5"
              >
                <X className="w-4 h-4" strokeWidth={2} />
                <span>Kecilkan</span>
              </button>
            </div>
            <div className="h-[60vh] min-h-[380px] w-full lg:h-[75vh] bg-black flex items-center justify-center">
              {isMp4Video(rawVideoUrl) ? (
                <video 
                  controls 
                  controlsList="nodownload nofullscreen"
                  disablePictureInPicture
                  playsInline
                  className="w-full h-full object-contain"
                  src={getEmbedUrl(rawVideoUrl)}
                >
                  Browser Anda tidak mendukung pemutaran video HTML5.
                </video>
              ) : (
                <iframe
                  src={getEmbedUrl(rawVideoUrl)}
                  className="w-full h-full border-0"
                  allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope"
                  title="Video Stimulus Perbesar"
                ></iframe>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LAYAR BLOKIR TOTAL (CURTAIN) JIKA KELUAR TAB ATAU SPLIT SCREEN */}
      {peringatanKeluar && (
        <div className="fixed inset-0 bg-slate-950/95 z-[999] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 border border-slate-200 space-y-5 text-center animate-scale-in">
            <div className="w-16 h-16 bg-[#FEF2F2] text-[#DC2626] rounded-full flex items-center justify-center mx-auto">
              <ShieldAlert className="w-8 h-8" strokeWidth={1.75} />
            </div>
            <h3 className="font-bold text-slate-900 text-lg">Peringatan Pelanggaran Ujian!</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Anda terdeteksi melakukan pelanggaran (keluar Fullscreen / split-screen / pindah tab). Ini adalah pelanggaran ke-<strong className="tabular-nums">{jumlahPeringatan}</strong> dari batas maksimal 3 kali. Jika mencapai 3 kali, ujian Anda akan otomatis diserahkan ke sistem!
            </p>
            <button 
              onClick={() => {
                if (window.innerWidth >= 1024 && document.documentElement.requestFullscreen) {
                  document.documentElement.requestFullscreen().catch(() => {});
                }
                isBlockingRef.current = false;
                setPeringatanKeluar(false);
              }}
              className="w-full min-h-[44px] py-3 bg-[#5E35B1] hover:bg-[#4527A0] text-white rounded-xl text-xs font-bold transition"
            >
              Saya Mengerti &amp; Kembali ke Ujian
            </button>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Selesai Ujian */}
      <Modal
        isOpen={modalKonfirmasi}
        onClose={() => setModalKonfirmasi(false)}
        maxWidth="max-w-sm"
        title="Konfirmasi Akhir Ujian"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button 
              type="button"
              onClick={() => setModalKonfirmasi(false)}
              className="min-h-[48px] py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-sm font-semibold transition"
            >
              Periksa Lagi
            </button>
            <button 
              type="button"
              onClick={() => simpanHasilKeDatabaseDirect()}
              className="min-h-[48px] py-2.5 bg-[#059669] hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition"
            >
              Ya, Selesai
            </button>
          </div>
        }
      >
        <div className="text-center space-y-3 py-2">
          <div className="w-12 h-12 bg-[#FFFBEB] text-[#D97706] rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Apakah Anda yakin ingin mengakhiri ujian dan menyerahkan seluruh jawaban? Tindakan ini tidak dapat dibatalkan.
          </p>
        </div>
      </Modal>
    </div>
  );
}
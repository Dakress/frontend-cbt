import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  ClipboardList,
  KeyRound,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

export default function PesertaHeader({
  user,
  activeMenu = 'dashboard',
  onOpenPasswordModal,
  onLogout,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const nama = user?.nama_lengkap || 'Peserta Ujian';
  const nim = user?.nim_username || '-';
  const initials = nama
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-[#5E35B1] text-white border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/peserta/dashboard" className="flex items-center space-x-2.5 shrink-0">
          <GraduationCap className="h-7 w-7 text-white" strokeWidth={1.75} />
          <span className="font-bold tracking-wider text-lg text-white">ELCRIT</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-2">
          <Link
            to="/peserta/dashboard"
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 ${
              activeMenu === 'dashboard'
                ? 'bg-[#774ECA] text-white'
                : 'text-purple-100 hover:bg-white/15'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" strokeWidth={1.75} />
            <span>Beranda</span>
          </Link>

          <Link
            to="/peserta/history"
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 ${
              activeMenu === 'history'
                ? 'bg-[#774ECA] text-white'
                : 'text-purple-100 hover:bg-white/15'
            }`}
          >
            <ClipboardList className="w-4 h-4" strokeWidth={1.75} />
            <span>Riwayat Nilai</span>
          </Link>

          {onOpenPasswordModal && (
            <button
              type="button"
              onClick={onOpenPasswordModal}
              className="min-h-[40px] bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5"
            >
              <KeyRound className="w-4 h-4" strokeWidth={1.75} />
              <span>Ganti Password</span>
            </button>
          )}

          <div className="flex items-center space-x-2.5 bg-white/10 px-3 py-1.5 rounded-full border border-white/10 ml-1">
            <div className="w-7 h-7 rounded-full bg-white text-[#5E35B1] flex items-center justify-center font-bold text-xs">
              {initials}
            </div>
            <div className="max-w-[140px]">
              <p className="text-xs font-bold text-white leading-tight truncate">{nama}</p>
              <p className="text-[10px] text-purple-200 truncate">ID: {nim}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition border border-white/10 inline-flex items-center gap-1.5 active:scale-[0.98]"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            <span>Keluar</span>
          </button>
        </nav>

        {/* Mobile Right Controls */}
        <div className="flex md:hidden items-center gap-2">
          <div className="flex items-center space-x-2 bg-white/10 px-2.5 py-1 rounded-full border border-white/10">
            <div className="w-6 h-6 rounded-full bg-white text-[#5E35B1] flex items-center justify-center font-bold text-[10px]">
              {initials}
            </div>
            <span className="text-xs font-semibold max-w-[90px] truncate">{nama}</span>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
          >
            {menuOpen ? <X className="w-5 h-5" strokeWidth={2} /> : <Menu className="w-5 h-5" strokeWidth={2} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {menuOpen && (
        <div className="md:hidden bg-[#4527A0] border-t border-white/10 px-4 py-3 space-y-1.5 animate-fade-in">
          <div className="px-3 py-2 text-[11px] text-purple-200 border-b border-white/10 mb-1">
            Masuk sebagai <span className="font-bold text-white">{nama}</span> (ID: {nim})
          </div>

          <Link
            to="/peserta/dashboard"
            onClick={() => setMenuOpen(false)}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold transition flex items-center gap-2.5 ${
              activeMenu === 'dashboard' ? 'bg-[#774ECA] text-white' : 'text-purple-100 hover:bg-white/10'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" strokeWidth={1.75} />
            <span>Beranda</span>
          </Link>

          <Link
            to="/peserta/history"
            onClick={() => setMenuOpen(false)}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold transition flex items-center gap-2.5 ${
              activeMenu === 'history' ? 'bg-[#774ECA] text-white' : 'text-purple-100 hover:bg-white/10'
            }`}
          >
            <ClipboardList className="w-4 h-4" strokeWidth={1.75} />
            <span>Riwayat Nilai</span>
          </Link>

          {onOpenPasswordModal && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenPasswordModal();
              }}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold text-purple-100 hover:bg-white/10 transition flex items-center gap-2.5 text-left"
            >
              <KeyRound className="w-4 h-4" strokeWidth={1.75} />
              <span>Ganti Password</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onLogout();
            }}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition flex items-center gap-2.5 text-left"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            <span>Keluar</span>
          </button>
        </div>
      )}
    </header>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  Clock,
  ClipboardCheck,
  Users,
  LogOut,
  Menu,
  X,
  GraduationCap,
} from 'lucide-react';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', to: '/admin/dashboard', Icon: LayoutDashboard },
  { key: 'bank-soal', label: 'Bank Soal', to: '/admin/bank-soal', Icon: FolderKanban },
  { key: 'sesi-ujian', label: 'Sesi Ujian', to: '/admin/sesi-ujian', Icon: Clock },
  { key: 'penilaian', label: 'Penilaian', to: '/admin/penilaian', Icon: ClipboardCheck },
  { key: 'manajemen-akun', label: 'Manajemen Akun', to: '/admin/manajemen-akun', Icon: Users },
];

export default function AdminLayout({
  title,
  subtitle,
  adminName = 'Admin',
  activeMenu,
  onLogout,
  headerActions,
  children,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const initials = adminName ? adminName.substring(0, 2).toUpperCase() : 'AD';

  const renderNavLinks = (onItemClick) => (
    <nav className="space-y-1.5">
      {NAV_ITEMS.map(({ key, label, to, Icon }) => {
        const isActive = activeMenu === key;
        return (
          <Link
            key={key}
            to={to}
            onClick={onItemClick}
            className={`flex items-center space-x-3 px-4 py-2.5 min-h-[44px] rounded-lg text-sm transition ${
              isActive
                ? 'bg-[#774ECA] text-white font-semibold'
                : 'text-purple-100 hover:bg-white/10 font-medium'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Mobile & Tablet Top Bar */}
      <div className="lg:hidden sticky top-0 z-30 bg-[#5E35B1] text-white px-4 py-3 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu navigasi"
            className="p-2 -ml-1 rounded-lg hover:bg-white/10 min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <Menu className="w-5 h-5" strokeWidth={2} />
          </button>
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-6 h-6 text-white" strokeWidth={1.75} />
            <span className="font-bold text-base tracking-wider">ELCRIT</span>
          </div>
        </div>

        <div className="flex items-center space-x-2 bg-white/10 px-3 py-1.5 rounded-full border border-white/10">
          <div className="w-7 h-7 rounded-full bg-white text-[#5E35B1] flex items-center justify-center font-bold text-xs">
            {initials}
          </div>
          <span className="text-xs font-semibold max-w-[100px] truncate">{adminName}</span>
        </div>
      </div>

      {/* Mobile Off-Canvas Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/50 animate-fade-in"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[80vw] bg-[#5E35B1] text-white flex flex-col justify-between p-5 z-10 animate-slide-in-left">
            <div>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-2.5">
                  <GraduationCap className="w-7 h-7 text-white" strokeWidth={1.75} />
                  <h2 className="font-bold text-lg tracking-wider text-white">ELCRIT</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup menu navigasi"
                  className="p-2 rounded-lg hover:bg-white/10 min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  <X className="w-5 h-5" strokeWidth={2} />
                </button>
              </div>
              {renderNavLinks(() => setDrawerOpen(false))}
            </div>

            <div className="space-y-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[44px] bg-white/10 hover:bg-white/20 text-white py-2.5 px-4 rounded-lg text-xs font-semibold transition flex items-center justify-center space-x-2"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.75} />
                <span>Keluar Sistem</span>
              </button>
              <p className="text-xs text-purple-200">ELCRIT CBT v1.0</p>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 bg-[#5E35B1] text-white flex-col justify-between p-6">
        <div>
          <div className="flex items-center space-x-3 mb-10">
            <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/10">
              <GraduationCap className="w-5 h-5 text-white" strokeWidth={1.75} />
            </div>
            <h2 className="font-bold text-xl tracking-wider text-white">ELCRIT</h2>
          </div>
          {renderNavLinks()}
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[44px] bg-white/10 hover:bg-white/20 text-white py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center space-x-2"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            <span>Keluar Sistem</span>
          </button>
          <div className="text-xs text-purple-200">
            <p>ELCRIT CBT v1.0</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto animate-fade-in">
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 lg:mb-8">
          <div>
            <h1 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            {subtitle && <p className="text-xs text-slate-600 mt-1">{subtitle}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {headerActions}
            <div className="hidden lg:flex items-center space-x-3 bg-white px-4 py-2 rounded-full border border-slate-200">
              <div className="w-8 h-8 rounded-full bg-[#5E35B1] text-white flex items-center justify-center font-bold text-xs">
                {initials}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{adminName}</p>
                <p className="text-[11px] text-slate-500">Admin</p>
              </div>
            </div>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Search, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../supabase';
import AdminLayout from '../components/AdminLayout';
import Modal from '../components/Modal';
import { useDialog } from '../components/useDialog';

export default function AdminManajemenAkun() {
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useDialog();
  const [adminName] = useState(() => {
    const storedUser = localStorage.getItem('user_cbt');
    if (!storedUser) return 'Admin';
    return JSON.parse(storedUser).nama_lengkap || 'Admin';
  });
  const [daftarUser, setDaftarUser] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  
  const [namaLengkap, setNamaLengkap] = useState('');
  const [nimUsername, setNimUsername] = useState('');
  const [password, setPassword] = useState('');
  const [roleUser, setRoleUser] = useState('peserta');
  const [showPassword, setShowPassword] = useState(false);

  const fetchUsers = useCallback(async () => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .in('role', ['peserta', 'pengawas'])
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Gagal memuat users:", error);
    } else if (data) {
      setDaftarUser(data);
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
      await fetchUsers();
    };
    init();
  }, [navigate, fetchUsers, showAlert]);

  const handleBukaModalTambah = () => {
    setIsEditMode(false);
    setSelectedUserId(null);
    setNamaLengkap('');
    setNimUsername('');
    setRoleUser('peserta');
    setPassword('123456');
    setShowPassword(false);
    setModalOpen(true);
  };

  const handleBukaModalEdit = (user) => {
    setIsEditMode(true);
    setSelectedUserId(user.id);
    setNamaLengkap(user.nama_lengkap);
    setNimUsername(user.nim_username);
    setPassword(user.password);
    setRoleUser(user.role || 'peserta');
    setShowPassword(false);
    setModalOpen(true);
  };

  const handleSimpanUser = async (e) => {
    e.preventDefault();

    if (!namaLengkap || !nimUsername || !password) {
      showAlert({ type: 'warning', message: 'Nama lengkap, NIM/Username, dan Password wajib diisi!' });
      return;
    }

    if (isEditMode) {
      const { error } = await supabase
        .from('users')
        .update({
          nama_lengkap: namaLengkap,
          nim_username: nimUsername,
          password: password,
          role: roleUser
        })
        .eq('id', selectedUserId);

      if (error) {
        showAlert({ type: 'error', message: 'Gagal mengupdate akun: ' + error.message });
      } else {
        showAlert({ type: 'success', message: 'Akun berhasil diperbarui!' });
        setModalOpen(false);
        fetchUsers();
      }
    } else {
      const { error } = await supabase
        .from('users')
        .insert([{
          nama_lengkap: namaLengkap,
          nim_username: nimUsername,
          password: password,
          role: roleUser,
          status_aktivitas: 'offline'
        }]);

      if (error) {
        showAlert({ type: 'error', message: 'Gagal membuat akun: ' + error.message });
      } else {
        showAlert({
          type: 'success',
          title: 'Akun Berhasil Dibuat',
          message: `Role: ${roleUser.toUpperCase()}\nNIM/Username: ${nimUsername}\nPassword: ${password}`,
        });
        setModalOpen(false);
        fetchUsers();
      }
    }
  };

  const handleDeleteUser = async (id, nama) => {
    const ok = await showConfirm({
      title: 'Hapus Akun',
      message: `Apakah Anda yakin ingin menghapus akun "${nama}"?`,
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (ok) {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', id);

      if (error) {
        showAlert({ type: 'error', message: 'Gagal menghapus akun: ' + error.message });
      } else {
        showAlert({ type: 'success', message: 'Akun berhasil dihapus.' });
        fetchUsers();
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user_cbt');
    navigate('/');
  };

  const filteredUser = daftarUser.filter(u => 
    u.nama_lengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.nim_username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AdminLayout
      title="Manajemen Akun Pengguna"
      subtitle="Kelola akun Peserta Ujian dan Pengawas Ruangan"
      adminName={adminName}
      activeMenu="manajemen-akun"
      onLogout={handleLogout}
      headerActions={
        <button 
          onClick={handleBukaModalTambah}
          className="min-h-[44px] bg-[#5E35B1] hover:bg-[#4527A0] text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2"
        >
          <UserPlus className="w-4 h-4" strokeWidth={1.75} />
          <span>Tambah Akun Baru</span>
        </button>
      }
    >
      <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <h2 className="text-sm font-semibold text-slate-900">Daftar Pengguna ({filteredUser.length})</h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau NIM..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-base sm:text-xs outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
          </div>
        </div>

        {/* Mobile Card View Daftar Pengguna */}
        <div className="md:hidden space-y-2.5">
          {filteredUser.length === 0 ? (
            <p className="text-center py-8 text-xs text-slate-400">Belum ada akun terdaftar.</p>
          ) : (
            filteredUser.map((user) => (
              <div key={user.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{user.nama_lengkap}</p>
                    <p className="font-mono text-xs text-[#5E35B1] font-semibold mt-0.5">{user.nim_username}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${user.role === 'pengawas' ? 'bg-[#FFFBEB] text-[#D97706]' : 'bg-[#EDE7F6] text-[#5E35B1]'}`}>
                    {user.role || 'peserta'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => handleBukaModalEdit(user)}
                    className="min-h-[40px] bg-[#D97706] hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center justify-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteUser(user.id, user.nama_lengkap)}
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

        {/* Desktop Table View Daftar Pengguna */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <th className="p-3 font-semibold">No</th>
                <th className="p-3 font-semibold">Nama Lengkap</th>
                <th className="p-3 font-semibold">NIM / Username</th>
                <th className="p-3 font-semibold">Role</th>
                <th className="p-3 font-semibold">Password</th>
                <th className="p-3 font-semibold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {filteredUser.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-400">Belum ada akun terdaftar.</td>
                </tr>
              ) : (
                filteredUser.map((user, idx) => (
                  <tr key={user.id} className="hover:bg-[#EDE7F6]/40 transition">
                    <td className="p-3 font-medium tabular-nums">{idx + 1}</td>
                    <td className="p-3 font-bold text-slate-900">{user.nama_lengkap}</td>
                    <td className="p-3 font-mono text-[#5E35B1] font-semibold">{user.nim_username}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${user.role === 'pengawas' ? 'bg-[#FFFBEB] text-[#D97706]' : 'bg-[#EDE7F6] text-[#5E35B1]'}`}>
                        {user.role || 'peserta'}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-slate-400">••••••••</td>
                    <td className="p-3 text-center">
                      <div className="inline-flex items-center gap-2">
                        <button 
                          onClick={() => handleBukaModalEdit(user)}
                          className="min-h-[36px] bg-[#D97706] hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg font-semibold transition inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Edit</span>
                        </button>
                        <button 
                          onClick={() => handleDeleteUser(user.id, user.nama_lengkap)}
                          className="min-h-[36px] bg-[#DC2626] hover:bg-red-700 text-white px-3 py-1.5 rounded-lg font-semibold transition inline-flex items-center gap-1"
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={isEditMode ? 'Edit Akun' : 'Tambah Akun Baru'}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button 
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[48px] py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-sm font-semibold transition"
            >
              Batal
            </button>
            <button 
              type="submit"
              form="form-manajemen-akun"
              className="min-h-[48px] py-2.5 bg-[#5E35B1] hover:bg-[#4527A0] text-white rounded-xl text-sm font-semibold transition"
            >
              Simpan Akun
            </button>
          </div>
        }
      >
        <form id="form-manajemen-akun" onSubmit={handleSimpanUser} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Peran / Role</label>
            <select 
              value={roleUser}
              onChange={(e) => setRoleUser(e.target.value)}
              className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1] bg-white font-semibold"
            >
              <option value="peserta">Peserta Ujian (Mahasiswa)</option>
              <option value="pengawas">Pengawas Ruangan</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Nama Lengkap</label>
            <input 
              type="text"
              required
              value={namaLengkap}
              onChange={(e) => setNamaLengkap(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {roleUser === 'peserta' ? 'NIM Mahasiswa' : 'Username Login'}
            </label>
            <input 
              type="text"
              required
              value={nimUsername}
              onChange={(e) => setNimUsername(e.target.value)}
              placeholder={roleUser === 'peserta' ? 'Contoh: 2026001' : 'Contoh: pengawas01'}
              className="w-full p-3 border border-slate-200 rounded-xl text-base sm:text-sm font-mono font-bold text-[#5E35B1] outline-none focus:ring-2 focus:ring-[#5E35B1]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full p-3 pr-12 border border-slate-200 rounded-xl text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#5E35B1]"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#5E35B1] min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                {showPassword ? <EyeOff className="w-5 h-5" strokeWidth={1.75} /> : <Eye className="w-5 h-5" strokeWidth={1.75} />}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
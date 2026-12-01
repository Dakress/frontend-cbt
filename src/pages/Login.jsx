import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { supabase } from '../supabase';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('nim_username', username.trim())
        .eq('password', password.trim())
        .single();

      if (error || !data) {
        setErrorMessage('ID atau Password salah!');
        setLoading(false);
        return;
      }

      // Update status_aktivitas menjadi 'online' jika yang login adalah peserta
      if (data.role === 'peserta') {
        await supabase
          .from('users')
          .update({ status_aktivitas: 'online' })
          .eq('id', data.id);
      }

      const safeUser = { ...data };
      delete safeUser.password;
      localStorage.setItem('user_cbt', JSON.stringify(safeUser));

      // Redirect berdasarkan role dari database
      if (data.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (data.role === 'pengawas') {
        navigate('/pengawas/dashboard');
      } else {
        navigate('/peserta/dashboard');
      }

    } catch (err) {
      console.error(err);
      setErrorMessage('Terjadi kesalahan pada sistem koneksi database.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 sm:p-8 border border-slate-200 animate-fade-up">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-[#5E35B1] rounded-full flex items-center justify-center mb-4">
            <GraduationCap className="h-8 w-8 text-white" strokeWidth={1.75} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">ELCRIT</h1>
          <p className="text-xs text-slate-500 mt-1 text-center">EFL Literary Response–Based Critical Thinking Test</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">NIM / Username</label>
            <input 
              type="text" 
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan ID Anda" 
              className="w-full h-12 px-3.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5E35B1] text-base sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Password</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password" 
              className="w-full h-12 px-3.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5E35B1] text-base sm:text-sm"
            />
          </div>

          {errorMessage && (
            <div className="p-3 bg-[#FEF2F2] border border-red-200 text-[#DC2626] text-xs rounded-lg font-semibold text-center">
              {errorMessage}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full min-h-[48px] bg-[#5E35B1] hover:bg-[#4527A0] active:scale-[0.98] text-white font-semibold py-2.5 px-4 rounded-xl transition-all duration-200 disabled:opacity-50"
          >
            {loading ? 'Memeriksa Database...' : 'Masuk ke Sistem'}
          </button>
        </form>
      </div>
    </div>
  );
}
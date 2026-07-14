import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button, Input, Alert } from '../../components/ui';
import { useAuthStore } from '../../stores/authStore';
import { Truck, Eye, EyeOff } from 'lucide-react';

export function LoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        if (authError.message.includes('Invalid login credentials')) {
          setError('Email atau password salah');
        } else if (authError.message.includes('Email not confirmed')) {
          setError('Email belum dikonfirmasi');
        } else {
          setError(authError.message);
        }
        return;
      }

      if (data.user) {
        const { data: profile, error: profileError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profileError || !profile) {
          setError('Profil user tidak ditemukan. Hubungi administrator.');
          await supabase.auth.signOut();
          return;
        }

        if (profile.status !== 'active') {
          setError('Akun Anda tidak aktif. Hubungi administrator.');
          await supabase.auth.signOut();
          return;
        }

        setUser(profile);

        try {
          await supabase.rpc('log_audit_action', {
            p_action: 'LOGIN',
            p_table_name: 'auth',
            p_record_id: profile.id,
            p_description: `User ${profile.full_name} logged in`,
            p_data_before: null,
            p_data_after: null,
          });
        } catch {
          // ignore audit errors
        }

        await supabase.from('login_history').insert({
          user_id: profile.id,
          ip_address: null,
          device_info: navigator.userAgent,
          session_id: data.session?.access_token?.slice(0, 20),
        });

        await supabase.from('user_sessions').upsert({
          user_id: profile.id,
          session_id: data.session?.access_token?.slice(0, 20),
          last_activity: new Date().toISOString(),
          is_online: true,
          device_info: navigator.userAgent,
        });

        navigate('/dashboard');
      }
    } catch (err) {
      setError('Terjadi kesalahan. Silakan coba lagi.');
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gray-100 dark:bg-gray-900">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-800 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-white rounded-full blur-3xl"></div>
        </div>
        <div className="relative z-10 flex flex-col justify-center items-center w-full p-12 text-white">
          <Truck className="w-20 h-20 mb-6" />
          <h1 className="text-4xl font-bold mb-4 text-center">Sistem Inventory</h1>
          <p className="text-xl text-blue-100 text-center max-w-md">
            Manajemen Sparepart Truk & Monitoring Aktivitas Karyawan
          </p>
          <div className="mt-12 grid grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold">Realtime</div>
              <div className="text-sm text-blue-200">Monitoring User</div>
            </div>
            <div>
              <div className="text-3xl font-bold">Multi-Role</div>
              <div className="text-sm text-blue-200">Access Control</div>
            </div>
            <div>
              <div className="text-3xl font-bold">Audit</div>
              <div className="text-sm text-blue-200">Trail Lengkap</div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex justify-center mb-8">
            <div className="flex items-center gap-3">
              <Truck className="w-10 h-10 text-blue-600" />
              <span className="text-2xl font-bold text-gray-900 dark:text-white">Retama Inventory System</span>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Selamat Datang</h2>
              <p className="text-gray-500 dark:text-gray-400 mt-2">Masuk ke akun Anda</p>
            </div>

            {error && (
              <Alert variant="error" className="mb-6">
                {error}
              </Alert>
            )}

            <form onSubmit={handleLogin} className="space-y-6">
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                required
                disabled={isLoading}
              />

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[34px] text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600 dark:text-gray-400">Ingat saya</span>
                </label>
                <a
                  href="/forgot-password"
                  className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  Lupa password?
                </a>
              </div>

              <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
                {isLoading ? 'Masuk...' : 'Masuk'}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
              Belum punya akun?{' '}
              <a href="#" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-medium">
                Hubungi Administrator
              </a>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-gray-400 dark:text-gray-500">
            &copy; 2026 Retama Inventory System. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}

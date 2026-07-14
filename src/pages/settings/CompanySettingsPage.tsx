import { useState, useEffect } from 'react';
import { Building2, Save, Upload } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Alert, Loading } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export function CompanySettingsPage() {
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const { data: settings, isLoading: isFetching } = useQuery({
    queryKey: ['company-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('company_settings')
        .select('*')
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
  });

  // Sync form data when settings load asynchronously
  useEffect(() => {
    if (settings) {
      setFormData({
        name: settings.name || '',
        phone: settings.phone || '',
        email: settings.email || '',
        address: settings.address || '',
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess(false);

    try {
      const { error: updateError } = await supabase
        .from('company_settings')
        .update(formData)
        .eq('id', settings?.id);

      if (updateError) throw updateError;

      queryClient.invalidateQueries({ queryKey: ['company-settings'] });
      setSuccess(true);
    } catch (err) {
      setError('Gagal menyimpan pengaturan');
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return <Loading text="Memuat pengaturan..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Pengaturan Perusahaan
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Kelola informasi perusahaan
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {success && (
            <Alert variant="success" onClose={() => setSuccess(false)}>
              Pengaturan berhasil disimpan
            </Alert>
          )}
          {error && (
            <Alert variant="error" onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Informasi Perusahaan
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <Input
              label="Nama Perusahaan"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Telepon"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Contoh: 021-1234567"
              />
              <Input
                label="Email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="contoh@email.com"
              />
            </div>

            <Input
              label="Alamat"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Alamat lengkap perusahaan"
            />

            <div className="pt-4">
              <Button type="submit" isLoading={isLoading}>
                <Save className="w-4 h-4 mr-2" />
                Simpan Pengaturan
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, LogIn, School, ShieldCheck } from 'lucide-react';
import { APP_IDENTITY, JENJANG_OPTIONS } from '../constants/sdmi.ts';
import { useEduhub } from '../context/EduhubContext.tsx';
import {
  initializeSdMiCatalog,
  registerOrUpdateTeacherProfile,
} from '../lib/eduhubService.ts';
import type { SchoolJenjang } from '../types/eduhub.ts';

interface AuthPortalProps {
  mode: 'login' | 'register';
}

export function AuthPortal({ mode }: AuthPortalProps) {
  const {
    firebaseUser,
    profile,
    isAdmin,
    schools,
    signInWithGoogle,
    refreshCatalog,
    refreshProfile,
    setCurrentView,
  } = useEduhub();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>(mode);
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [jenjangFilter, setJenjangFilter] = useState<'all' | SchoolJenjang>('all');
  const [selectedSchoolId, setSelectedSchoolId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(mode);
  }, [mode]);

  useEffect(() => {
    if (firebaseUser && !name) {
      setName(profile?.name || firebaseUser.displayName || '');
    }
    if (profile) {
      setNip(profile.nip || '');
      setSelectedSchoolId(profile.schoolId || '');
    }
  }, [firebaseUser, profile, name]);

  const activeSchools = useMemo(
    () =>
      schools.filter(
        (s) =>
          s.isActive &&
          (jenjangFilter === 'all' || s.jenjang === jenjangFilter)
      ),
    [schools, jenjangFilter]
  );

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const user = await signInWithGoogle();
      if (user) {
        setName((prev) => prev || user.displayName || '');
      }
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Gagal masuk dengan akun Google.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSeedCatalog = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    setErrorMsg(null);
    try {
      await initializeSdMiCatalog(firebaseUser.uid);
      await refreshCatalog();
      setSuccessMsg('Data 10 sekolah SD/MI Kecamatan Asemrowo & 15 mata pelajaran berhasil disiapkan.');
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Gagal menginisialisasi data sekolah.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!name.trim() || name.trim().length < 2) {
      setErrorMsg('Nama lengkap guru wajib diisi minimal 2 karakter.');
      return;
    }

    const chosenSchool = schools.find((s) => s.id === selectedSchoolId);
    if (!chosenSchool) {
      setErrorMsg('Anda wajib memilih sekolah asal (SD/MI Kecamatan Asemrowo).');
      return;
    }

    setSubmitting(true);
    try {
      let currentUser = firebaseUser;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
      }
      if (!currentUser || !currentUser.email) {
        throw new Error('Autentikasi akun Google diperlukan untuk menyelesaikan registrasi.');
      }

      await registerOrUpdateTeacherProfile({
        uid: currentUser.uid,
        name: name.trim(),
        email: currentUser.email,
        nip: nip.trim(),
        school: chosenSchool,
        photoUrl: currentUser.photoURL || '',
        existingProfile: profile,
        isAdminAccount: isAdmin,
      });

      await Promise.all([refreshProfile(), refreshCatalog()]);
      setSuccessMsg('Profil guru SD/MI berhasil disimpan.');
      setCurrentView('teacher-dashboard');
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Gagal menyimpan registrasi guru.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Context Column */}
        <div className="lg:col-span-5 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 p-8 flex flex-col justify-between space-y-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-blue-700 tracking-wide">
              {APP_IDENTITY.location}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 leading-snug">
              Portal Akun Guru SD/MI Asemrowo
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Khusus pendidik jenjang SD Negeri, SD Swasta, MI Negeri, dan MI Swasta di
              Kecamatan Asemrowo untuk mengunggah dan mengelola media pembelajaran digital.
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Ketentuan Registrasi:</p>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>Menggunakan akun Google terverifikasi untuk keamanan akses.</span>
              </li>
              <li className="flex items-start gap-2">
                <School className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>Wajib memilih sekolah asal SD atau MI di Kecamatan Asemrowo.</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>Semua media unggahan diverifikasi oleh Admin Kecamatan sebelum tayang.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Interactive Column */}
        <div className="lg:col-span-7 p-8">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6 w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('login')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk Guru / Admin
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Registrasi Guru SD/MI
            </button>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              {successMsg}
            </div>
          )}

          {activeTab === 'login' ? (
            <div className="space-y-6">
              {!firebaseUser ? (
                <>
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
                      Masuk dengan Akun Google
                    </h2>
                    <p className="text-sm text-slate-600">
                      Jika Anda sudah terdaftar, Anda akan langsung diarahkan ke Dashboard Guru
                      atau Panel Admin.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleGoogleLogin}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{submitting ? 'Memproses...' : 'Masuk dengan Google'}</span>
                  </button>

                  <p className="text-xs text-slate-500">
                    Baru pertama kali bergabung?{' '}
                    <button
                      type="button"
                      onClick={() => setActiveTab('register')}
                      className="font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Buka formulir Registrasi Guru SD/MI
                    </button>
                  </p>
                </>
              ) : (
                <div className="space-y-5">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                    <p className="text-xs text-slate-500">Masuk sebagai</p>
                    <p className="font-semibold text-slate-900">
                      {profile?.name || firebaseUser.displayName || firebaseUser.email}
                    </p>
                    <p className="text-xs text-slate-600">{firebaseUser.email}</p>
                    {profile && (
                      <p className="text-xs font-medium text-blue-700 pt-1">
                        {profile.schoolName} ({profile.schoolType})
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {profile ? (
                      <button
                        type="button"
                        onClick={() => setCurrentView('teacher-dashboard')}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                      >
                        Buka Dashboard Guru
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveTab('register')}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                      >
                        Lengkapi Registrasi Sekolah Asal
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setCurrentView('admin-dashboard')}
                        className="px-5 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                      >
                        Buka Panel Admin
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
                  {profile ? 'Perbarui Profil Guru SD/MI' : 'Registrasi Guru SD/MI'}
                </h2>
                <p className="text-sm text-slate-600">
                  Pilih satuan pendidikan SD atau MI asal Anda di Kecamatan Asemrowo.
                </p>
              </div>

              {schools.length === 0 && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-3 text-sm text-amber-900">
                  <p className="font-medium">
                    Daftar sekolah SD/MI di database belum diinisialisasi.
                  </p>
                  {isAdmin ? (
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={handleSeedCatalog}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                    >
                      {seeding
                        ? 'Menyiapkan Data...'
                        : 'Inisialisasi 10 Sekolah SD/MI & 15 Mata Pelajaran'}
                    </button>
                  ) : (
                    <p className="text-xs text-amber-800">
                      Silakan hubungi Admin Kecamatan Asemrowo untuk mengaktifkan daftar sekolah
                      SD/MI terlebih dahulu.
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Nama Lengkap &amp; Gelar <span className="text-rose-600">*</span>
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Siti Aminah, S.Pd."
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-nip"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  NIP / NUPTK (Opsional)
                </label>
                <input
                  id="reg-nip"
                  type="text"
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder="Contoh: 198704122015032001"
                  className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-jenjang"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Filter Jenjang SD/MI
                  </label>
                  <select
                    id="reg-jenjang"
                    value={jenjangFilter}
                    onChange={(e) => {
                      setJenjangFilter(e.target.value as 'all' | SchoolJenjang);
                      setSelectedSchoolId('');
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <option value="all">Semua (SD Negeri/Swasta &amp; MI Negeri/Swasta)</option>
                    {JENJANG_OPTIONS.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="reg-school"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Sekolah Asal (Wajib) <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="reg-school"
                    required
                    value={selectedSchoolId}
                    onChange={(e) => setSelectedSchoolId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <option value="">-- Pilih Sekolah SD/MI --</option>
                    {activeSchools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.jenjang})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={submitting || schools.length === 0}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Menyimpan...'
                    : firebaseUser
                      ? 'Simpan Profil Guru SD/MI'
                      : 'Daftar & Masuk dengan Google'}
                </button>
                {firebaseUser && isAdmin && (
                  <button
                    type="button"
                    onClick={() => setCurrentView('admin-dashboard')}
                    className="text-xs font-semibold text-slate-700 hover:text-blue-700 cursor-pointer"
                  >
                    Ke Panel Admin
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

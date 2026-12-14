import { APP_IDENTITY } from '../constants/sdmi.ts';
import { useEduhub } from '../context/EduhubContext.tsx';

export function Footer() {
  const { setCurrentView, firebaseUser, profile, isAdmin } = useEduhub();

  return (
    <footer className="bg-white border-t border-slate-200 mt-20 no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-200">
          <div className="md:col-span-6 space-y-2">
            <p className="font-display text-lg font-bold tracking-tight text-slate-900">
              {APP_IDENTITY.name}
            </p>
            <p className="text-sm font-semibold text-blue-700">
              {APP_IDENTITY.tagline}
            </p>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              {APP_IDENTITY.subtitle}
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 tracking-wide">
              Navigasi Portal
            </p>
            <ul className="space-y-2 text-sm text-slate-700">
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentView('landing')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Beranda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentView('gallery')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Galeri Publik SD/MI
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentView(
                      firebaseUser ? (profile ? 'teacher-dashboard' : 'register') : 'login'
                    )
                  }
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  {firebaseUser ? 'Dashboard Guru' : 'Masuk / Registrasi Guru'}
                </button>
              </li>
              {isAdmin && (
                <li>
                  <button
                    type="button"
                    onClick={() => setCurrentView('admin-dashboard')}
                    className="hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    Dashboard Admin
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 tracking-wide">
              Cakupan Satuan Pendidikan
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Khusus Guru SD Negeri, SD Swasta, MI Negeri, dan MI Swasta se-Kecamatan
              Asemrowo, Kota Surabaya (Kelas I–VI · Fase A, B, dan C).
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} {APP_IDENTITY.name} — {APP_IDENTITY.location}.
          </p>
          <p>{APP_IDENTITY.subtitle}</p>
        </div>
      </div>
    </footer>
  );
}

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useEduhub } from '../context/EduhubContext.tsx';
import type { AppView } from '../types/eduhub.ts';

export function Navbar() {
  const {
    firebaseUser,
    profile,
    isAdmin,
    currentView,
    setCurrentView,
    setEditingMedia,
  } = useEduhub();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = (view: AppView) => {
    if (view !== 'upload-media') {
      setEditingMedia(null);
    }
    setCurrentView(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{ label: string; view: AppView }> = [
    { label: 'Beranda', view: 'landing' },
    { label: 'Galeri Media', view: 'gallery' },
  ];

  if (firebaseUser) {
    if (profile) {
      navItems.push({ label: 'Dashboard Guru', view: 'teacher-dashboard' });
    } else {
      navItems.push({ label: 'Registrasi Guru', view: 'register' });
    }
    if (isAdmin) {
      navItems.push({ label: 'Panel Admin', view: 'admin-dashboard' });
    }
  } else {
    navItems.push({ label: 'Registrasi', view: 'register' });
    navItems.push({ label: 'Masuk', view: 'login' });
  }

  const handlePrimaryAction = () => {
    if (!firebaseUser) {
      navigate('login');
      return;
    }
    if (!profile) {
      navigate('register');
      return;
    }
    setEditingMedia(null);
    navigate('upload-media');
  };

  const primaryLabel = !firebaseUser
    ? 'Masuk Guru'
    : !profile
      ? 'Lengkapi Profil'
      : 'Unggah Media';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200 no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors cursor-pointer"
        >
          ASEMROWO EDUHUB
        </button>

        <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => navigate(item.view)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-blue-700 border-blue-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {primaryLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.view}
              type="button"
              onClick={() => navigate(item.view)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentView === item.view
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
          >
            {primaryLabel}
          </button>
        </div>
      )}
    </header>
  );
}

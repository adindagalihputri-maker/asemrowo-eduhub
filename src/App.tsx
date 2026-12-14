/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthPortal } from './components/AuthPortal.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { Navbar } from './components/Navbar.tsx';
import { PublicGallery } from './components/PublicGallery.tsx';
import { TeacherDashboard } from './components/TeacherDashboard.tsx';
import { UploadMediaForm } from './components/UploadMediaForm.tsx';
import { EduhubProvider, useEduhub } from './context/EduhubContext.tsx';

function MainShell() {
  const { currentView, authReady } = useEduhub();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        {!authReady && (currentView === 'teacher-dashboard' || currentView === 'admin-dashboard' || currentView === 'upload-media') ? (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-sm text-slate-500">
            Memverifikasi sesi akun...
          </div>
        ) : (
          <>
            {currentView === 'landing' && <LandingPage />}
            {currentView === 'gallery' && <PublicGallery />}
            {currentView === 'login' && <AuthPortal mode="login" />}
            {currentView === 'register' && <AuthPortal mode="register" />}
            {currentView === 'teacher-dashboard' && <TeacherDashboard />}
            {currentView === 'upload-media' && <UploadMediaForm />}
            {currentView === 'admin-dashboard' && <AdminDashboard />}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EduhubProvider>
        <MainShell />
      </EduhubProvider>
    </ErrorBoundary>
  );
}

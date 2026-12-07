import React from 'react';
import { ProgressProvider } from './context/ProgressContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { ThemeProvider } from './context/ThemeContext';
import { DuelLalaPage } from './pages/DuelLalaPage';
import { HomePage } from './pages/HomePage';
import { KaliBagiPage } from './pages/KaliBagiPage';
import { TambahKurangPage } from './pages/TambahKurangPage';
import { TantanganWaktuPage } from './pages/TantanganWaktuPage';
import { TebakGambarPage } from './pages/TebakGambarPage';
import { ModeKilatPage } from './pages/ModeKilatPage';
import { OfflineIndicator } from './components/OfflineIndicator';

function AppRoutes() {
  const { path } = useRouter();

  if (path === '/tambah-kurang') {
    return <TambahKurangPage />;
  }

  if (path === '/kali-bagi') {
    return <KaliBagiPage />;
  }

  if (path === '/duel-lala') {
    return <DuelLalaPage />;
  }

  if (path === '/tantangan-waktu') {
    return <TantanganWaktuPage />;
  }

  if (path === '/tebak-gambar') {
    return <TebakGambarPage />;
  }

  if (path === '/mode-kilat') {
    return <ModeKilatPage />;
  }

  return <HomePage />;
}

export default function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <ProgressProvider>
          <AppRoutes />
          <OfflineIndicator />
        </ProgressProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}

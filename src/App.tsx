import React from 'react';
import { ProgressProvider } from './context/ProgressContext';
import { RouteTransitionShell, RouterProvider, useRouter } from './context/RouterContext';
import { ThemeProvider } from './context/ThemeContext';
import { DuelLalaPage } from './pages/DuelLalaPage';
import { HomePage } from './pages/HomePage';
import { KaliBagiPage } from './pages/KaliBagiPage';
import { MengenalAngkaPage } from './pages/MengenalAngkaPage';
import { PenjagaAngkaPage } from './pages/PenjagaAngkaPage';
import { TambahKurangPage } from './pages/TambahKurangPage';
import { TantanganWaktuPage } from './pages/TantanganWaktuPage';
import { TebakGambarPage } from './pages/TebakGambarPage';
import { ModeKilatPage } from './pages/ModeKilatPage';
import { PapanPrestasiPage } from './pages/PapanPrestasiPage';
import { MengenalWaktuPage } from './pages/MengenalWaktuPage';
import { OfflineIndicator } from './components/OfflineIndicator';
import { UpdateNotifier } from './components/UpdateNotifier';

function AppRoutes() {
  const { path } = useRouter();

  let page: React.ReactNode = <HomePage />;

  if (path === '/mengenal-angka') {
    page = <MengenalAngkaPage />;
  } else if (path === '/tambah-kurang') {
    page = <TambahKurangPage />;
  } else if (path === '/kali-bagi') {
    page = <KaliBagiPage />;
  } else if (path === '/penjaga-angka') {
    page = <PenjagaAngkaPage />;
  } else if (path === '/duel-lala') {
    page = <DuelLalaPage />;
  } else if (path === '/tantangan-waktu') {
    page = <TantanganWaktuPage />;
  } else if (path === '/tebak-gambar') {
    page = <TebakGambarPage />;
  } else if (path === '/mode-kilat') {
    page = <ModeKilatPage />;
  } else if (path === '/papan-prestasi') {
    page = <PapanPrestasiPage />;
  } else if (path === '/mengenal-waktu') {
    page = <MengenalWaktuPage />;
  }

  return <RouteTransitionShell>{page}</RouteTransitionShell>;
}

export default function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <ProgressProvider>
          <AppRoutes />
          <OfflineIndicator />
          <UpdateNotifier />
        </ProgressProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}

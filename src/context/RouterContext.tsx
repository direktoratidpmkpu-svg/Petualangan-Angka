import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { RoutePath } from '../types/app';
import { audioManager } from '../utils/audioManager';

export type RouteTransitionStage = 'idle' | 'exiting' | 'entering';
export type RouteTransitionDirection = 'forward' | 'back';

interface RouterContextValue {
  path: RoutePath;
  navigate: (to: RoutePath) => void;
  transitionStage: RouteTransitionStage;
  transitionDirection: RouteTransitionDirection;
  isTransitioning: boolean;
}

const VALID_ROUTES: readonly RoutePath[] = [
  '/',
  '/mengenal-angka',
  '/tambah-kurang',
  '/kali-bagi',
  '/penjaga-angka',
  '/duel-lala',
  '/tantangan-waktu',
  '/tebak-gambar',
  '/mode-kilat',
  '/papan-prestasi',
  '/mengenal-waktu',
];

const EXIT_DURATION_MS = 150;
const ENTER_DURATION_MS = 270;

function normalizePath(pathname: string): RoutePath {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if ((VALID_ROUTES as readonly string[]).includes(cleaned)) {
    return cleaned as RoutePath;
  }
  return '/';
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function resolveDirection(from: RoutePath, to: RoutePath): RouteTransitionDirection {
  if (to === '/' && from !== '/') {
    return 'back';
  }
  return 'forward';
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [path, setPath] = useState<RoutePath>(() => normalizePath(window.location.pathname));
  const [transitionStage, setTransitionStage] = useState<RouteTransitionStage>('idle');
  const [transitionDirection, setTransitionDirection] =
    useState<RouteTransitionDirection>('forward');

  const currentPathRef = useRef<RoutePath>(path);
  const exitTimerRef = useRef<number | null>(null);
  const enterTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
  }, []);

  const performTransition = useCallback(
    (
      next: RoutePath,
      options: { pushHistory: boolean; direction?: RouteTransitionDirection }
    ) => {
      const from = currentPathRef.current;

      if (next === from && exitTimerRef.current === null) {
        return;
      }

      clearTimers();
      audioManager.stopAll();

      if (options.pushHistory && window.location.pathname !== next) {
        window.history.pushState({}, '', next);
      }

      const direction = options.direction ?? resolveDirection(from, next);
      setTransitionDirection(direction);

      // Instant switch for accessibility when user prefers reduced motion
      if (prefersReducedMotion()) {
        currentPathRef.current = next;
        setPath(next);
        setTransitionStage('idle');
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      setTransitionStage('exiting');

      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        currentPathRef.current = next;
        setPath(next);
        window.scrollTo({ top: 0, behavior: 'auto' });
        setTransitionStage('entering');

        enterTimerRef.current = window.setTimeout(() => {
          enterTimerRef.current = null;
          setTransitionStage('idle');
        }, ENTER_DURATION_MS);
      }, EXIT_DURATION_MS);
    },
    [clearTimers]
  );

  useEffect(() => {
    const handlePopState = () => {
      const next = normalizePath(window.location.pathname);
      performTransition(next, {
        pushHistory: false,
        direction: resolveDirection(currentPathRef.current, next),
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      clearTimers();
    };
  }, [clearTimers, performTransition]);

  const navigate = useCallback(
    (to: RoutePath) => {
      const next = normalizePath(to);
      performTransition(next, { pushHistory: true });
    },
    [performTransition]
  );

  return (
    <RouterContext.Provider
      value={{
        path,
        navigate,
        transitionStage,
        transitionDirection,
        isTransitioning: transitionStage !== 'idle',
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter harus digunakan di dalam RouterProvider');
  }
  return ctx;
}

/**
 * Wraps the active page view so every route change glides smoothly with a soft fade + gentle slide.
 * Leaves no CSS transform applied in the 'idle' state so fixed overlays and sticky headers behave cleanly.
 */
export function RouteTransitionShell({ children }: { children: React.ReactNode }) {
  const { path, transitionStage, transitionDirection } = useRouter();

  const transitionClass =
    transitionStage === 'exiting'
      ? transitionDirection === 'back'
        ? 'route-transition-exit-back'
        : 'route-transition-exit-forward'
      : transitionStage === 'entering'
        ? transitionDirection === 'back'
          ? 'route-transition-enter-back'
          : 'route-transition-enter-forward'
        : '';

  return (
    <div
      key={path}
      data-route-transition={transitionStage}
      className={transitionClass || undefined}
    >
      {children}
    </div>
  );
}

interface AppLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: RoutePath;
}

export function AppLink({ to, onClick, children, ...rest }: AppLinkProps) {
  const { navigate } = useRouter();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onClick?.(event);
    navigate(to);
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}

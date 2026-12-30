import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useMockStore } from '../store/mockStore';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const PREVIEW_SESSION_KEY = 'cb-pwa-preview-mode';
const SOURCE_SESSION_KEY = 'cb-pwa-source-session';
const DISMISS_STORAGE_KEY = 'cb-pwa-install-dismissed-at';
const SNOOZE_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Capture query parameters and install events immediately at module boot
// before AppShell's History API sync or BootPreloader runs.
let bootCapturedSourcePwa = false;
let bootCapturedPreviewFlag: boolean | null = null;
let capturedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(evt: BeforeInstallPromptEvent | null) => void>();
const installedListeners = new Set<() => void>();

function initBootCapture() {
  if (typeof window === 'undefined') return;

  try {
    const params = new URLSearchParams(window.location.search);
    const sourceParam = params.get('source');
    const pwaParam = params.get('pwa');

    if (sourceParam === 'pwa') {
      bootCapturedSourcePwa = true;
      window.sessionStorage.setItem(SOURCE_SESSION_KEY, '1');
    } else if (window.sessionStorage.getItem(SOURCE_SESSION_KEY) === '1') {
      bootCapturedSourcePwa = true;
    }

    if (pwaParam === '1' || pwaParam === 'true') {
      bootCapturedPreviewFlag = true;
      window.sessionStorage.setItem(PREVIEW_SESSION_KEY, '1');
    } else if (pwaParam === '0' || pwaParam === 'false') {
      bootCapturedPreviewFlag = false;
      bootCapturedSourcePwa = false;
      window.sessionStorage.removeItem(PREVIEW_SESSION_KEY);
      window.sessionStorage.removeItem(SOURCE_SESSION_KEY);
    } else if (window.sessionStorage.getItem(PREVIEW_SESSION_KEY) === '1') {
      bootCapturedPreviewFlag = true;
    }
  } catch {
    // Ignore restricted storage / URL parsing edge cases
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    capturedDeferredPrompt = event as BeforeInstallPromptEvent;
    promptListeners.forEach((cb) => cb(capturedDeferredPrompt));
  });

  window.addEventListener('appinstalled', () => {
    capturedDeferredPrompt = null;
    promptListeners.forEach((cb) => cb(null));
    installedListeners.forEach((cb) => cb());
  });
}

initBootCapture();

function detectDisplayStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (typeof window.matchMedia === 'function') {
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches
    ) {
      return true;
    }
  }
  return false;
}

function detectIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isClassicIos = /iPad|iPhone|iPod/i.test(ua);
  const isIpadOsDesktop =
    window.navigator.platform === 'MacIntel' &&
    typeof window.navigator.maxTouchPoints === 'number' &&
    window.navigator.maxTouchPoints > 1;
  return isClassicIos || isIpadOsDesktop;
}

function detectIosSafari(): boolean {
  if (!detectIosDevice() || typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isThirdPartyIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua);
  return !isThirdPartyIosBrowser;
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  return coarsePointer || window.innerWidth < 1024;
}

function isDismissSnoozeActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number.parseInt(raw, 10);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < SNOOZE_DURATION_MS;
  } catch {
    return false;
  }
}

export interface PwaContextValue {
  /** True when launched as an installed standalone PWA or via manifest start_url (?source=pwa) */
  isStandalonePwa: boolean;
  /** True when user enabled browser preview (?pwa=1 or Settings toggle) */
  isPwaPreview: boolean;
  /** True whenever the mobile PWA layout (Login landing + Necklace Beads + no sidebar) should render */
  isPwaMode: boolean;
  /** True when visiting from a mobile browser outside standalone PWA mode */
  isMobileBrowser: boolean;
  /** True on iOS / iPadOS devices */
  isIosDevice: boolean;
  /** True specifically on iOS Safari */
  isIosSafari: boolean;
  /** True when Chromium's native beforeinstallprompt event is ready */
  canPromptInstall: boolean;
  /** True once appinstalled fired in this session */
  justInstalled: boolean;
  /** True if the user recently snoozed the automatic mobile install popup */
  installBannerDismissed: boolean;
  /** Triggers native browser install dialog when available */
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  /** Snoozes the automatic install popup for 7 days */
  dismissInstallPrompt: () => void;
  /** Manually re-opens the install popup (e.g. from Settings or HomePage) */
  openManualInstallGuide: () => void;
  /** True when user explicitly asked to view the install modal/sheet */
  manualInstallOpen: boolean;
  closeManualInstallGuide: () => void;
  /** True while the floating PwaInstallPrompt card is visible on screen */
  installPromptVisible: boolean;
  setInstallPromptVisible: (visible: boolean) => void;
  /** Triggers native install if available, otherwise opens the manual install guide */
  requestInstallOrGuide: () => Promise<void>;
  /** Toggle mobile PWA UI preview directly in any browser */
  setPwaPreview: (enabled: boolean) => void;
}

const PwaContext = createContext<PwaContextValue | null>(null);

export const PwaProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const applyPwaDefaultTheme = useMockStore((s) => s.applyPwaDefaultTheme);

  const [isDisplayStandalone, setIsDisplayStandalone] = useState<boolean>(() =>
    detectDisplayStandalone()
  );
  const [isSourcePwa] = useState<boolean>(() => bootCapturedSourcePwa);
  const [isPwaPreview, setIsPwaPreviewState] = useState<boolean>(
    () => bootCapturedPreviewFlag === true
  );
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    detectMobileViewport()
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() => capturedDeferredPrompt);
  const [justInstalled, setJustInstalled] = useState(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(
    () => isDismissSnoozeActive()
  );
  const [manualInstallOpen, setManualInstallOpen] = useState(false);
  const [installPromptVisible, setInstallPromptVisible] = useState(false);

  const isIosDevice = useMemo(() => detectIosDevice(), []);
  const isIosSafari = useMemo(() => detectIosSafari(), []);

  // Listen for live display-mode transitions & viewport changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standaloneMq = window.matchMedia('(display-mode: standalone)');
    const coarseMq = window.matchMedia('(pointer: coarse)');

    const syncDisplay = () => setIsDisplayStandalone(detectDisplayStandalone());
    const syncMobile = () => setIsMobileViewport(detectMobileViewport());

    if (typeof standaloneMq.addEventListener === 'function') {
      standaloneMq.addEventListener('change', syncDisplay);
    } else if (typeof standaloneMq.addListener === 'function') {
      standaloneMq.addListener(syncDisplay);
    }

    if (typeof coarseMq.addEventListener === 'function') {
      coarseMq.addEventListener('change', syncMobile);
    } else if (typeof coarseMq.addListener === 'function') {
      coarseMq.addListener(syncMobile);
    }

    window.addEventListener('resize', syncMobile);

    return () => {
      if (typeof standaloneMq.removeEventListener === 'function') {
        standaloneMq.removeEventListener('change', syncDisplay);
      } else if (typeof standaloneMq.removeListener === 'function') {
        standaloneMq.removeListener(syncDisplay);
      }
      if (typeof coarseMq.removeEventListener === 'function') {
        coarseMq.removeEventListener('change', syncMobile);
      } else if (typeof coarseMq.removeListener === 'function') {
        coarseMq.removeListener(syncMobile);
      }
      window.removeEventListener('resize', syncMobile);
    };
  }, []);

  // Subscribe to captured beforeinstallprompt & appinstalled events
  useEffect(() => {
    const onPrompt = (evt: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(evt);
    };
    const onInstalled = () => {
      setJustInstalled(true);
      setManualInstallOpen(false);
    };
    promptListeners.add(onPrompt);
    installedListeners.add(onInstalled);
    // Sync immediately in case event fired between initial render and effect
    setDeferredPrompt(capturedDeferredPrompt);
    return () => {
      promptListeners.delete(onPrompt);
      installedListeners.delete(onInstalled);
    };
  }, []);

  const isStandalonePwa = isDisplayStandalone || isSourcePwa;
  const isPwaMode = isStandalonePwa || isPwaPreview;
  const isMobileBrowser = isMobileViewport && !isStandalonePwa;

  // Sync html[data-pwa="true"] attribute for CSS targeting
  useEffect(() => {
    const root = document.documentElement;
    if (isPwaMode) {
      root.dataset.pwa = 'true';
    } else {
      delete root.dataset.pwa;
    }
  }, [isPwaMode]);

  // Auto-select Transparent theme on first mobile app launch if user has not picked a custom theme
  useEffect(() => {
    if (isPwaMode) {
      applyPwaDefaultTheme();
    }
  }, [isPwaMode, applyPwaDefaultTheme]);

  const triggerInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'unavailable'
  > => {
    const promptEvt = deferredPrompt ?? capturedDeferredPrompt;
    if (!promptEvt) return 'unavailable';
    // BeforeInstallPromptEvent is strictly single-use per spec; clear it immediately
    // so a dismissed or failed attempt cleanly falls back to the manual install guide.
    capturedDeferredPrompt = null;
    setDeferredPrompt(null);
    try {
      await promptEvt.prompt();
      const choice = await promptEvt.userChoice;
      if (choice.outcome === 'accepted') {
        setJustInstalled(true);
        setManualInstallOpen(false);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const dismissInstallPrompt = useCallback(() => {
    setInstallBannerDismissed(true);
    setManualInstallOpen(false);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage unavailability
    }
  }, []);

  const openManualInstallGuide = useCallback(() => {
    setManualInstallOpen(true);
  }, []);

  const closeManualInstallGuide = useCallback(() => {
    setManualInstallOpen(false);
  }, []);

  const requestInstallOrGuide = useCallback(async () => {
    const outcome = await triggerInstall();
    if (outcome === 'unavailable') {
      setManualInstallOpen(true);
    }
  }, [triggerInstall]);

  const setPwaPreview = useCallback((enabled: boolean) => {
    setIsPwaPreviewState(enabled);
    try {
      if (enabled) {
        window.sessionStorage.setItem(PREVIEW_SESSION_KEY, '1');
      } else {
        window.sessionStorage.removeItem(PREVIEW_SESSION_KEY);
      }
    } catch {
      // Ignore storage unavailability
    }
  }, []);

  const value = useMemo<PwaContextValue>(
    () => ({
      isStandalonePwa,
      isPwaPreview,
      isPwaMode,
      isMobileBrowser,
      isIosDevice,
      isIosSafari,
      canPromptInstall: deferredPrompt !== null,
      justInstalled,
      installBannerDismissed,
      triggerInstall,
      dismissInstallPrompt,
      openManualInstallGuide,
      manualInstallOpen,
      closeManualInstallGuide,
      installPromptVisible,
      setInstallPromptVisible,
      requestInstallOrGuide,
      setPwaPreview,
    }),
    [
      isStandalonePwa,
      isPwaPreview,
      isPwaMode,
      isMobileBrowser,
      isIosDevice,
      isIosSafari,
      deferredPrompt,
      justInstalled,
      installBannerDismissed,
      triggerInstall,
      dismissInstallPrompt,
      openManualInstallGuide,
      manualInstallOpen,
      closeManualInstallGuide,
      installPromptVisible,
      requestInstallOrGuide,
      setPwaPreview,
    ]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
};

export function usePwa(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error('usePwa must be used within a PwaProvider');
  }
  return ctx;
}

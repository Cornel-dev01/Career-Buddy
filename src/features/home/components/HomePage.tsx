import React, { Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  Download,
  Eye,
  Gamepad2,
  GraduationCap,
  Heart,
  LockKeyhole,
  LogOut,
  Menu,
  MessageCircleHeart,
  Palette,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import OrbitalCards from '../../../shared/components/OrbitalCards/OrbitalCards';
import { useMockStore } from '../../../shared/store/mockStore';
import { usePwa } from '../../../shared/pwa';
import { UserRole } from '../../../shared/types/ecr';
import { COLOR_THEMES } from '../../../shared/theme/themes';

const OwlEvolution3D = React.lazy(() =>
  import('../../../shared/components/three/OwlEvolution3D').then((m) => ({
    default: m.OwlEvolution3D,
  }))
);

const GRADE_OPTIONS = [
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
];

const NAV_LINKS = [
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'zones', label: 'Quest Zones', href: '#zones' },
  { id: 'roles', label: 'Parents & Safety', href: '#roles' },
] as const;

const QUEST_ZONES = [
  {
    zone: 'Zone 1',
    name: 'Origin Camp',
    tag: 'Start Here',
    desc: 'Share your hobbies, favorite subjects, and dreams in your own words — and start with your cozy owl egg.',
    icon: Compass,
    accent: 'text-teal-700 bg-teal-50 border-teal-200 dark:text-teal-300 dark:bg-teal-500/15 dark:border-teal-500/35',
  },
  {
    zone: 'Zone 2',
    name: 'Career Village',
    tag: 'Explore',
    desc: 'Visit real-world career paths matched to you, see what a typical day looks like, and try quick mini-quests.',
    icon: Sparkles,
    accent: 'text-cyan-700 bg-cyan-50 border-cyan-200 dark:text-cyan-300 dark:bg-cyan-500/15 dark:border-cyan-500/35',
  },
  {
    zone: 'Zone 3',
    name: 'Skill Academy',
    tag: 'Build',
    desc: 'Line up high school subjects with calm, bite-sized quests and projects that build real confidence.',
    icon: BookOpen,
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-500/35',
  },
  {
    zone: 'Zone 4',
    name: 'Mentor Tower',
    tag: 'Support',
    desc: "Check in with Dr Who's-Who AI, share how school feels, ask big questions, and update your plan anytime.",
    icon: MessageCircleHeart,
    accent: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-500/15 dark:border-indigo-500/35',
  },
  {
    zone: 'Zone 5',
    name: 'Hall of Vanguards',
    tag: 'Celebrate',
    desc: 'Collect badges, milestones, and a printable student career record you can take to school or applications.',
    icon: Award,
    accent: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-500/35',
  },
] as const;

const ZONE_FLIGHT_VECTORS = [
  { x: -230, y: -14, rot: -10, start: 0.0, end: 0.56 },
  { x: -120, y: -30, rot: -6, start: 0.08, end: 0.64 },
  { x: 0, y: -40, rot: 3, start: 0.14, end: 0.7 },
  { x: 120, y: -30, rot: 6, start: 0.08, end: 0.64 },
  { x: 230, y: -14, rot: 10, start: 0.0, end: 0.56 },
] as const;

const YOUTH_SAFETY_PROMISES = [
  {
    icon: Clock3,
    title: 'Zero Countdown Pressure',
    desc: 'No stressful timers — explore at your own calm pace.',
  },
  {
    icon: ShieldCheck,
    title: 'Earned by Exploring',
    desc: 'Every badge and quest is unlocked through curiosity and effort.',
  },
  {
    icon: Heart,
    title: 'Auto-Refilling Focus Hearts',
    desc: 'Mistakes are part of growing — hearts gently recharge on their own.',
  },
  {
    icon: Eye,
    title: 'Simple 2D Option Anytime',
    desc: 'Switch between 3D scenes and clean 2D cards with one tap.',
  },
] as const;

export const HomePage: React.FC = () => {
  const {
    authSession,
    loginAccount,
    loadDemoHeroAccount,
    logoutToHome,
    registerAccount,
    setActiveSection,
    startOwlIntro,
    rewards,
    appearance,
    setColorTheme,
    toggleReducedMotion3D,
  } = useMockStore();
  const {
    isStandalonePwa,
    requestInstallOrGuide,
    setPwaPreview,
  } = usePwa();
  const isSignedIn = authSession.isAuthenticated;
  const reducedMotion3D = rewards?.reducedMotion3D ?? false;
  const primaryButtonColor = 'bg-teal-700 hover:bg-teal-800';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNavId, setActiveNavId] = useState<string>('');
  const zonesRef = useRef<HTMLElement | null>(null);
  const zoneGridRef = useRef<HTMLDivElement | null>(null);
  const zoneSlotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const zoneMoverRefs = useRef<(HTMLDivElement | null)[]>([]);
  const zoneChevronRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [authRole, setAuthRole] = useState<UserRole>('learner');
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);

  // Clean independent Character Creation state (zero pre-filled student defaults)
  const [regName, setRegName] = useState('');
  const [regCallsign, setRegCallsign] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regGradeOrCred, setRegGradeOrCred] = useState('');
  const [regSchool, setRegSchool] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCompanionName, setRegCompanionName] = useState('');
  const [regHeroMotto, setRegHeroMotto] = useState('');
  const [regAvatarDataUrl, setRegAvatarDataUrl] = useState<string | undefined>(
    undefined
  );

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Close mobile nav on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  // Honor direct hash links (e.g., /#how-it-works) after client-side mount
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash || hash === 'top') return;
    const raf = window.requestAnimationFrame(() => {
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'auto' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Highlight active section in sticky navbar while scrolling (clear on hero & auth)
  useEffect(() => {
    const navIds = new Set<string>(NAV_LINKS.map((link) => link.id));
    const observedIds = ['hero', ...NAV_LINKS.map((link) => link.id), 'auth'];
    const sections = observedIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const visibleRatios = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleRatios.set(entry.target.id, entry.intersectionRatio);
          } else {
            visibleRatios.delete(entry.target.id);
          }
        });

        if (window.scrollY < 120) {
          setActiveNavId('');
          return;
        }
        const best = Array.from(visibleRatios.entries()).sort((a, b) => b[1] - a[1])[0];
        if (!best) return;
        setActiveNavId(navIds.has(best[0]) ? best[0] : '');
      },
      { rootMargin: '-22% 0px -55% 0px', threshold: [0.05, 0.25, 0.5] }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  // Scroll-linked "attach to the site" assembly for the 5 Quest Zone cards
  useEffect(() => {
    const section = zonesRef.current;
    if (!section) return;

    const snapAllDocked = () => {
      zoneMoverRefs.current.forEach((mover) => {
        if (!mover) return;
        mover.style.transform = '';
        mover.style.opacity = '1';
        mover.style.boxShadow = '';
        mover.dataset.docked = 'true';
      });
      zoneChevronRefs.current.forEach((chevron) => {
        if (!chevron) return;
        chevron.style.opacity = '1';
      });
    };

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      snapAllDocked();
      return;
    }

    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    const easeOutBackSoft = (t: number) => {
      const c1 = 0.95;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };

    let rafId = 0;

    const paint = () => {
      rafId = 0;
      const vh = window.innerHeight || 900;
      const vw = window.innerWidth || 1280;
      const isDesktopRow = vw >= 1024;
      const motionScale = vw < 640 ? 0.52 : vw < 1024 ? 0.72 : 1;

      const gridEl = zoneGridRef.current ?? section;
      const gridRect = gridEl.getBoundingClientRect();
      const enterStart = vh * 0.95;
      const enterEnd = vh * 0.3;
      const sectionRaw = clamp01((enterStart - gridRect.top) / Math.max(1, enterStart - enterEnd));

      ZONE_FLIGHT_VECTORS.forEach((vec, idx) => {
        const mover = zoneMoverRefs.current[idx];
        const slot = zoneSlotRefs.current[idx];
        if (!mover || !slot) return;

        let local: number;
        if (isDesktopRow) {
          local = clamp01((sectionRaw - vec.start) / (vec.end - vec.start));
        } else {
          const rect = slot.getBoundingClientRect();
          const cardStart = vh * 0.98;
          const cardEnd = vh * 0.58;
          local = clamp01((cardStart - rect.top) / Math.max(1, cardStart - cardEnd));
        }

        const docked = local >= 0.96;
        if (docked) {
          mover.style.transform = 'translate3d(0px, 0px, 0px) scale(1) rotate(0deg)';
          mover.style.opacity = '1';
          mover.style.boxShadow = '';
          if (mover.dataset.docked !== 'true') {
            mover.dataset.docked = 'true';
          }
        } else {
          const eased = easeOutBackSoft(local);
          const remain = 1 - eased;
          const tx = vec.x * motionScale * remain;
          const ty = vec.y * motionScale * remain;
          const rot = vec.rot * remain;
          const scale = 1 + 0.065 * Math.max(0, 1 - local);
          const opacity = Math.min(1, 0.12 + local * 1.45);
          const lift = Math.max(0, 1 - local);
          const blurPx = 18 + lift * 28;
          const spreadY = 8 + lift * 18;
          const shadowAlpha = (0.04 + lift * 0.18).toFixed(3);

          mover.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0px) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;
          mover.style.opacity = opacity.toFixed(3);
          mover.style.boxShadow = `0 ${spreadY.toFixed(0)}px ${blurPx.toFixed(0)}px -12px rgba(15, 23, 42, ${shadowAlpha})`;
          if (mover.dataset.docked === 'true') {
            mover.dataset.docked = 'false';
          }
        }

        const chevron = zoneChevronRefs.current[idx];
        if (chevron) {
          chevron.style.opacity = docked ? '1' : '0';
        }
      });
    };

    const schedulePaint = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(paint);
      }
    };

    paint();
    window.addEventListener('scroll', schedulePaint, { passive: true });
    window.addEventListener('resize', schedulePaint, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedulePaint);
      window.removeEventListener('resize', schedulePaint);
    };
  }, []);

  const handleLogoClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    setActiveNavId('');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const handleReturnToWorkspace = () => {
    setMobileMenuOpen(false);
    setActiveSection('overview');
  };

  const handleRoleSelection = (selectedRole: UserRole) => {
    if (selectedRole === authRole) return;
    setAuthRole(selectedRole);
    setCreateStep(1);
    setRegGradeOrCred(
      selectedRole === 'learner' ? '' : 'Clinical Career Mentor, Ed.D.'
    );
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRegAvatarDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const canAdvanceStep1 =
    regName.trim().length > 0 &&
    regEmail.trim().length > 0 &&
    regPassword.length >= 6;

  const handleAuthSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (authTab === 'register') {
      if (authRole === 'learner' && createStep < 3) {
        if (createStep === 1 && !canAdvanceStep1) return;
        setCreateStep((prev) => (prev === 1 ? 2 : 3));
        return;
      }
      if (!regName.trim() || !regEmail.trim()) return;
      if (authRole === 'learner') {
        startOwlIntro({
          fullName: regName,
          email: regEmail,
          role: 'learner',
          gradeOrCredential: regGradeOrCred,
          school: regSchool,
          callsign: regCallsign,
          companionName: regCompanionName,
          heroMotto: regHeroMotto,
          avatarDataUrl: regAvatarDataUrl,
        });
        return;
      }
      registerAccount({
        fullName: regName,
        email: regEmail,
        role: 'doctor',
        gradeOrCredential: regGradeOrCred,
      });
      return;
    }

    loginAccount({
      email: loginEmail.trim() || 'explorer@careerbuddy.edu',
      role: authRole,
    });
  };

  const previewInitials =
    regName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'CB';

  return (
    <div id="top" className="cb-page-root min-h-[100dvh] bg-[var(--cb-bg)] text-[var(--cb-text)]">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/90">
        <div className="mx-auto flex w-full max-w-[1760px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-10 xl:px-14">
          <a
            href="#top"
            onClick={handleLogoClick}
            className="flex min-w-0 items-center gap-2 sm:gap-3"
            aria-label="Career Buddy — back to top"
          >
            <span className="h-8 w-8 shrink-0 overflow-hidden rounded-xl border border-teal-200 bg-white shadow-xs min-[360px]:h-9 min-[360px]:w-9 sm:h-10 sm:w-10 dark:border-teal-500/40 dark:bg-slate-800">
              <img
                src="/logo/owl-doctor.svg"
                alt=""
                className="h-full w-full object-contain"
              />
            </span>
            <span className="min-w-0">
              <span className="block whitespace-nowrap font-display text-[14px] font-bold tracking-tight text-slate-900 min-[360px]:text-[15px] sm:text-lg dark:text-white">
                Career Buddy
              </span>
              <span className="hidden truncate text-[11px] font-medium text-teal-700 sm:block md:hidden lg:block dark:text-teal-300">
                Career Explorer · Grades 4–12
              </span>
            </span>
          </a>

          <nav aria-label="Landing page sections" className="hidden items-center gap-1 md:flex lg:gap-2">
            {NAV_LINKS.map((link) => {
              const isActive = activeNavId === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  aria-current={isActive ? 'true' : undefined}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold transition lg:px-3 lg:text-sm ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-200'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-teal-800 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-teal-200'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!isStandalonePwa && (
              <button
                type="button"
                onClick={() => void requestInstallOrGuide()}
                className="hidden min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-teal-200 bg-teal-50/80 px-3 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-100 md:inline-flex dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install App</span>
              </button>
            )}
            {isSignedIn ? (
              <button
                type="button"
                onClick={handleReturnToWorkspace}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold text-white shadow-xs transition sm:px-4 ${primaryButtonColor}`}
              >
                <span className="hidden sm:inline">Back to Workspace</span>
                <span className="sm:hidden">Workspace</span>
                <ArrowRight className="hidden h-3.5 w-3.5 sm:inline" />
              </button>
            ) : (
              <a
                href="#auth"
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold text-white shadow-xs transition sm:px-4 ${primaryButtonColor}`}
              >
                Get Started
                <ArrowRight className="hidden h-3.5 w-3.5 min-[380px]:inline" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-landing-nav"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 md:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-landing-nav"
            aria-label="Mobile navigation"
            className="border-t border-slate-200/80 bg-white px-4 py-3 md:hidden dark:border-slate-700/80 dark:bg-slate-900"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = activeNavId === link.id;
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-200'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="h-4 w-4 opacity-50" />
                  </a>
                );
              })}
              {!isStandalonePwa && (
                <div className="mt-1 flex gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void requestInstallOrGuide();
                    }}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200"
                  >
                    <Download className="h-4 w-4" />
                    <span>Install App</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setPwaPreview(true);
                    }}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Smartphone className="h-4 w-4 text-teal-600" />
                    <span>Mobile Preview</span>
                  </button>
                </div>
              )}
              <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                {isSignedIn ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logoutToHome();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                ) : (
                  <a
                    href="#auth"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-xs transition ${primaryButtonColor}`}
                  >
                    <GraduationCap className="h-4 w-4" />
                    Create Account or Sign In
                  </a>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* HERO */}
        <section id="hero" className="mx-auto w-full max-w-[1760px] px-4 py-5 sm:px-6 sm:py-12 lg:px-10 lg:py-16 xl:px-14">
          <div className="grid items-center gap-6 sm:gap-10 lg:grid-cols-12">
            <div className="space-y-4 sm:space-y-6 lg:col-span-7">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-bold text-teal-800 sm:gap-2 sm:px-3.5 sm:text-xs dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Compass className="h-3.5 w-3.5 shrink-0" />
                <span className="min-[380px]:hidden">Grades 4–12 · Career Quest</span>
                <span className="hidden min-[380px]:inline">
                  Grades 4–12 · Career Explorer &amp; Quest Companion
                </span>
              </span>

              <h1 className="font-display text-[26px] font-extrabold leading-[1.15] tracking-tight text-slate-900 min-[380px]:text-3xl sm:text-5xl lg:leading-[1.1] dark:text-white">
                Discover careers you&apos;ll love —{' '}
                <span className="bg-gradient-to-r from-teal-700 via-cyan-600 to-amber-600 bg-clip-text text-transparent dark:from-teal-300 dark:via-cyan-300 dark:to-amber-300">
                  one quest at a time.
                </span>
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                An AI-powered career quest that helps students explore real
                careers, pick the right school subjects, build a step-by-step
                roadmap, and save every milestone in a private learning record —
                alongside Dr Who&apos;s-Who AI and a growing owl companion.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {isSignedIn ? (
                  <>
                    <button
                      type="button"
                      onClick={handleReturnToWorkspace}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white shadow-sm transition sm:w-auto ${primaryButtonColor}`}
                    >
                      <Compass className="h-4 w-4" />
                      Return to Workspace
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={logoutToHome}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </>
                ) : (
                  <a
                    href="#auth"
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white shadow-sm transition sm:w-auto ${primaryButtonColor}`}
                  >
                    <GraduationCap className="h-4 w-4" />
                    Start Free Quest
                    <ArrowRight className="h-4 w-4" />
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5 sm:gap-2.5 sm:pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 sm:px-3 sm:py-1.5 sm:text-xs dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                  <BookOpen className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  Career &amp; Subject Planning
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 sm:px-3 sm:py-1.5 sm:text-xs dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                  <MessageCircleHeart className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                  AI Career Guide
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 sm:px-3 sm:py-1.5 sm:text-xs dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  Safe &amp; Ad-Free Play
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="hud-panel rounded-2xl p-4 shadow-sm sm:rounded-3xl sm:p-6">
                <div
                  className={
                    reducedMotion3D
                      ? 'overflow-hidden rounded-xl'
                      : 'overflow-hidden rounded-2xl border border-[var(--cb-border)]'
                  }
                >
                  <Suspense
                    fallback={
                      <div className="flex h-56 items-center justify-center bg-[var(--cb-surface-alt)] text-xs font-semibold text-teal-600 sm:h-64 dark:text-teal-400">
                        Loading your owl companion...
                      </div>
                    }
                  >
                    <OwlEvolution3D
                      level={20}
                      mode="card"
                      showBadge={false}
                      followCursor
                      isolateCurrentStage
                      zoomFactor={0.66}
                      reducedMotion={reducedMotion3D}
                      className={reducedMotion3D ? 'w-full' : 'h-56 w-full sm:h-64'}
                    />
                  </Suspense>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                      Your Quest Companion
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      Great Horned Owl or Barn Owl
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleReducedMotion3D}
                    aria-pressed={reducedMotion3D}
                    title={reducedMotion3D ? 'Switch to 3D view' : 'Switch to Simple 2D view'}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-teal-300/70 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800 transition hover:bg-teal-100 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200 dark:hover:bg-teal-500/25"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {reducedMotion3D ? 'Simple 2D' : '3D View'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="scroll-mt-20" aria-label="How Career Buddy works">
          <OrbitalCards
            eyebrow="How It Works"
            headline='From "I have no idea yet" to a clear, step-by-step career quest.'
            cardCount={6}
            radiusX={36}
            radiusY={20}
            farFade={0.42}
            farBlur={2.5}
            icon1="target"
            title1="Share What Excites You"
            text1="Tell us about your favorite hobbies, school subjects, and dreams in your own words."
            icon2="sparkle"
            title2="Explore Real Careers"
            text2="Peek inside matched careers with day-in-the-life snapshots and quick try-it mini-quests."
            icon3="layout"
            title3="Plan Your Subjects"
            text3="See which high school subjects and skills line up with the paths you like best."
            icon4="lightning"
            title4="Build Your Roadmap"
            text4="Follow calm, bite-sized steps each term that grow and change along with you."
            icon5="chat-circle-dots"
            title5="Chat With Dr Who's-Who AI"
            text5="Ask questions anytime, reflect on how school feels, and tweak your plan with your youth-safe AI guide."
            icon6="squares-four"
            title6="Collect Your Story"
            text6="Keep every project, badge, and milestone in a student career record you own."
          />
        </section>

        {/* 5 QUEST ZONES */}
        <section
          ref={zonesRef}
          id="zones"
          className="scroll-mt-20 overflow-x-clip border-y border-[var(--cb-border)] bg-[var(--cb-surface-alt)]/55 py-10 sm:py-16 lg:py-20"
        >
          <div className="mx-auto w-full max-w-[1760px] px-4 sm:px-6 lg:px-10 xl:px-14">
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                The 5 Quest Zones
              </p>
              <h2 className="mt-2 text-balance font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                Your path unlocks one calm step at a time
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                No giant wall of menus on day one. Every zone opens naturally as
                you share your story and try a few fun activities.
              </p>
            </div>

            <div
              ref={zoneGridRef}
              className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5"
            >
              {QUEST_ZONES.map((item, idx) => {
                const Icon = item.icon;
                const tilt = idx % 2 === 0 ? '-1.2deg' : '1.2deg';
                return (
                  <div
                    key={item.name}
                    ref={(el) => {
                      zoneSlotRefs.current[idx] = el;
                    }}
                    className="relative flex flex-col"
                  >
                    {/* Visible dashed docking slot that the card attaches into */}
                    <span
                      aria-hidden="true"
                      className="quest-zone-slot pointer-events-none absolute inset-[2px] rounded-2xl"
                    />
                    <div
                      ref={(el) => {
                        zoneMoverRefs.current[idx] = el;
                      }}
                      data-docked="false"
                      className="quest-zone-mover relative flex h-full flex-col"
                    >
                      <article
                        tabIndex={0}
                        style={{ '--qz-tilt': tilt } as React.CSSProperties}
                        className="quest-zone-card--animated relative flex h-full flex-col rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs outline-none focus-visible:ring-2 focus-visible:ring-teal-500/60"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`quest-zone-icon inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.accent}`}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {idx + 1}/5 · {item.tag}
                          </span>
                        </div>
                        <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                          {item.zone}
                        </p>
                        <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
                          {item.name}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-[13px] dark:text-slate-300">
                          {item.desc}
                        </p>
                      </article>
                    </div>
                    {idx < QUEST_ZONES.length - 1 && (
                      <span
                        ref={(el) => {
                          zoneChevronRefs.current[idx] = el;
                        }}
                        aria-hidden="true"
                        className="quest-zone-chevron pointer-events-none absolute -right-4 top-1/2 z-10 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)] text-slate-400 shadow-xs lg:flex dark:text-slate-500"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FOR STUDENTS, PARENTS & SCHOOLS + YOUTH SAFETY */}
        <section
          id="roles"
          className="scroll-mt-20 border-b border-[var(--cb-border)] py-10 sm:py-16 lg:py-20"
        >
          <div className="mx-auto w-full max-w-[1760px] px-4 sm:px-6 lg:px-10 xl:px-14">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                Built for Real Life &amp; Real Safety
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                Designed for students, trusted by parents &amp; schools
              </h2>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-2 sm:mt-10">
              <article className="rounded-3xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-2xs sm:p-8">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-300">
                  <GraduationCap className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                  For Students (Grades 4–12)
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  A welcoming, stress-free place to figure out what you enjoy —
                  with no pressure to pick one forever job today.
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                    Short, encouraging quests that earn XP, coins, and badges
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                    Your own private career journal, subject helper, and trophy vault
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                    Answer in your own words — even with quick voice notes
                  </li>
                </ul>
              </article>

              <article className="rounded-3xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-2xs sm:p-8">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <UserCheck className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                  For Parents &amp; Schools
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Youth-safe AI guidance that keeps career exploration calm,
                  structured, and transparent at every grade level.
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    Age-appropriate AI guidance tailored to Grades 4–12
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    Clear subject plans, career interests, and progress milestones in one record
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    <strong>Privacy-first &amp; ad-free</strong> — designed for focused, distraction-free learning
                  </li>
                </ul>
              </article>
            </div>

            {/* Youth-Safe Guarantee Strip */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {YOUTH_SAFETY_PROMISES.map((promise) => {
                const Icon = promise.icon;
                return (
                  <div
                    key={promise.title}
                    className="flex items-start gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/50 p-4 dark:border-teal-500/30 dark:bg-teal-500/10"
                  >
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-300" />
                    <div>
                      <p className="text-xs font-bold text-teal-950 dark:text-teal-100">
                        {promise.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-snug text-teal-900/90 dark:text-teal-200/90">
                        {promise.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ACCOUNT PORTAL */}
        <section
          id="auth"
          className="scroll-mt-20 mx-auto flex w-full max-w-[1760px] items-center px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-20 xl:px-14"
        >
          <div className="grid w-full items-center gap-8 sm:gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-800 dark:border dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Gamepad2 className="h-3.5 w-3.5" />
                {authTab === 'register' && authRole === 'learner'
                  ? 'Create Your Explorer'
                  : 'Enter Career Buddy'}
              </span>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {authRole === 'doctor'
                  ? 'Mentor Console & Private Notes'
                  : authTab === 'register'
                  ? 'Create Your Level 1 Profile & Begin'
                  : 'Welcome Back, Explorer'}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {authRole === 'doctor'
                  ? 'Review student career records, guide check-ins, and keep private mentor notes strictly separate from learner views.'
                  : 'Every answer you share in Career Buddy is 100% yours. Start at Level 1 with your owl egg and unlock all 5 quest zones at your own pace.'}
              </p>
              <div className="space-y-3 pt-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-700/80 dark:bg-slate-800/70">
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Unlock 5 Progressive Quest Zones
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-300">
                    Origin Camp → Career Village → Skill Academy → Mentor Tower → Hall of Vanguards. Level up naturally with zero stress or timers.
                  </p>
                </div>
                <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-500/35 dark:bg-teal-500/10">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-teal-950 dark:text-teal-100">
                    <ShieldCheck className="h-4 w-4 text-teal-700 dark:text-teal-300" />
                    {authRole === 'doctor'
                      ? 'Full Mentor Access'
                      : 'Your Own Voice, Your Own Pace'}
                  </p>
                  <p className="mt-1 text-xs text-teal-900 dark:text-teal-200">
                    {authRole === 'doctor'
                      ? 'All 5 learning record stages and private mentor notes stay right where you need them.'
                      : 'No preset stereotypes or forced answers — share what matters to you to uncover matched careers.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:rounded-3xl sm:p-8 lg:col-span-7 dark:border-slate-700/80 dark:bg-slate-900/90">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-700/70">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('register');
                      setCreateStep(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      authTab === 'register'
                        ? `${primaryButtonColor} text-white shadow-xs`
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {authRole === 'learner' ? 'Create Hero' : 'Register'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      authTab === 'login'
                        ? `${primaryButtonColor} text-white shadow-xs`
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <LockKeyhole className="h-3.5 w-3.5" />
                    Sign In
                  </button>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <span className="font-medium text-slate-500 dark:text-slate-400">Mode:</span>
                  <button
                    type="button"
                    onClick={() => handleRoleSelection('learner')}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      authRole === 'learner'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-500 hover:bg-teal-50 hover:text-teal-800 dark:text-slate-300 dark:hover:bg-teal-500/20 dark:hover:text-teal-200'
                    }`}
                  >
                    Student Hero
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSelection('doctor')}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      authRole === 'doctor'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-500 hover:bg-teal-50 hover:text-teal-800 dark:text-slate-300 dark:hover:bg-teal-500/20 dark:hover:text-teal-200'
                    }`}
                  >
                    Career Doctor
                  </button>
                </span>
              </div>

              {authTab === 'register' && authRole === 'learner' ? (
                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-5">
                  {/* 3-Step Character Creation Progress */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { num: 1 as const, label: '1. Hero Info' },
                      { num: 2 as const, label: '2. World & Look' },
                      { num: 3 as const, label: '3. Launch!' },
                    ].map((s) => {
                      const active = createStep === s.num;
                      const done = createStep > s.num;
                      return (
                        <button
                          key={s.num}
                          type="button"
                          onClick={() => {
                            if (s.num === 1 || canAdvanceStep1) {
                              setCreateStep(s.num);
                            }
                          }}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 font-game text-[11px] font-bold uppercase tracking-wider transition ${
                            active
                              ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-100'
                              : done
                              ? 'border-emerald-300 bg-emerald-50/70 text-emerald-800 dark:border-emerald-500/45 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400'
                          }`}
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : null}
                          <span>{s.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* STEP 1: HERO IDENTITY */}
                  {createStep === 1 && (
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Full Name *
                          </span>
                          <input
                            type="text"
                            required
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="Your full name"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Hero Callsign / Nickname{' '}
                            <span className="font-normal text-slate-400">(optional)</span>
                          </span>
                          <input
                            type="text"
                            value={regCallsign}
                            onChange={(e) => setRegCallsign(e.target.value)}
                            placeholder="What should Dr Who's-Who call you?"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Current Grade
                          </span>
                          <select
                            value={regGradeOrCred}
                            onChange={(e) => setRegGradeOrCred(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          >
                            <option value="">Choose your grade...</option>
                            {GRADE_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            School Name{' '}
                            <span className="font-normal text-slate-400">(optional)</span>
                          </span>
                          <input
                            type="text"
                            value={regSchool}
                            onChange={(e) => setRegSchool(e.target.value)}
                            placeholder="Type your school name"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Email Address *
                          </span>
                          <input
                            type="email"
                            required
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            placeholder="you@school.edu"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Password * (min 6 chars)
                          </span>
                          <input
                            type="password"
                            required
                            minLength={6}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Create a secure password"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={!canAdvanceStep1}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-center font-game text-[11px] font-bold uppercase leading-snug tracking-wider text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-xs ${primaryButtonColor}`}
                      >
                        <span className="min-[380px]:hidden">Next: Customize Your Owl</span>
                        <span className="hidden min-[380px]:inline">
                          Next: Style Your World &amp; Companion
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </button>
                    </div>
                  )}

                  {/* STEP 2: WORLD THEME, PHOTO & COMPANION (ZERO FORCED TRAITS) */}
                  {createStep === 2 && (
                    <div className="space-y-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                          <Palette className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                          Pick Your World Theme (Live Preview!)
                        </span>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {COLOR_THEMES.map((theme) => {
                            const active = appearance.colorTheme === theme.id;
                            const isGlass = theme.id === 'liquid-glass';
                            if (isGlass) {
                              return (
                                <button
                                  key={theme.id}
                                  type="button"
                                  onClick={() => setColorTheme(theme.id)}
                                  className={`cb-glass-card col-span-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                                    active
                                      ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-100'
                                      : 'border-sky-200 bg-sky-50/70 text-slate-800 hover:bg-white dark:border-sky-500/35 dark:bg-slate-800/80 dark:text-slate-100'
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    <span
                                      className="h-5 w-5 shrink-0 rounded-full border border-white/85 shadow-2xs"
                                      style={{
                                        background:
                                          'radial-gradient(circle at 28% 22%, #ffffff 0%, #7dd3fc 48%, #0066d6 100%)',
                                      }}
                                    />
                                    <span>{theme.name}</span>
                                    <span className="hidden text-[11px] font-normal text-slate-500 sm:inline dark:text-slate-300">
                                      · {theme.tagline}
                                    </span>
                                  </span>
                                  {theme.badge && (
                                    <span className="shrink-0 rounded-full bg-teal-600 px-2 py-0.5 font-game text-[10px] font-bold tracking-wide text-white">
                                      {theme.badge}
                                    </span>
                                  )}
                                </button>
                              );
                            }
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                onClick={() => setColorTheme(theme.id)}
                                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                                  active
                                    ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-100'
                                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                                }`}
                              >
                                <span
                                  className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                                  style={{
                                    background: `linear-gradient(135deg, ${theme.swatches[0]} 50%, ${theme.swatches[1]} 50%)`,
                                  }}
                                />
                                <span className="truncate">{theme.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Name Your Owl Companion{' '}
                            <span className="font-normal text-slate-400">(optional)</span>
                          </span>
                          <input
                            type="text"
                            value={regCompanionName}
                            onChange={(e) => setRegCompanionName(e.target.value)}
                            placeholder="Dr Who's-Who"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                        <div className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Hero Avatar Photo{' '}
                            <span className="font-normal text-slate-400">(optional)</span>
                          </span>
                          <div className="mt-1 flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-700 font-display text-xs font-bold text-white">
                              {regAvatarDataUrl ? (
                                <img
                                  src={regAvatarDataUrl}
                                  alt="Hero avatar preview"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                previewInitials
                              )}
                            </div>
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800">
                              <Camera className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                              <span>{regAvatarDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleAvatarUpload}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      <label className="block">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Your Own Hero Motto{' '}
                          <span className="font-normal text-slate-400">(optional, completely in your own words)</span>
                        </span>
                        <input
                          type="text"
                          value={regHeroMotto}
                          onChange={(e) => setRegHeroMotto(e.target.value)}
                          placeholder="Write anything that inspires you—or leave blank!"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                        />
                      </label>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setCreateStep(1)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Back
                        </button>
                        <button
                          type="submit"
                          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 font-game text-xs font-bold uppercase tracking-wider text-white shadow-sm transition ${primaryButtonColor}`}
                        >
                          <span>Preview My Hero Card</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: LEVEL 1 HERO CARD PREVIEW & LAUNCH */}
                  {createStep === 3 && (
                    <div className="space-y-4">
                      <div className="overflow-hidden rounded-2xl border border-teal-200 bg-teal-50/40 p-4 dark:border-teal-500/35 dark:bg-teal-950/35">
                        <div className="grid items-center gap-4 sm:grid-cols-12">
                          <div className="sm:col-span-7">
                            <div className="flex items-center gap-3">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-teal-700 font-display text-sm font-bold text-white shadow-xs">
                                {regAvatarDataUrl ? (
                                  <img
                                    src={regAvatarDataUrl}
                                    alt={regName}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  previewInitials
                                )}
                              </div>
                              <div className="min-w-0">
                                <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-0.5 font-game text-[10px] font-bold uppercase tracking-wider text-white">
                                  Lv 1 · Rookie Explorer
                                </span>
                                <h3 className="mt-1 truncate font-display text-lg font-bold text-slate-900 dark:text-white">
                                  {regCallsign.trim() || regName.trim() || 'New Hero'}
                                </h3>
                                <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                                  {regGradeOrCred || 'Student Explorer'}
                                  {regSchool.trim() ? ` · ${regSchool.trim()}` : ''}
                                </p>
                              </div>
                            </div>

                            {regHeroMotto.trim() && (
                              <p className="mt-3 rounded-xl border border-teal-200/80 bg-white/80 px-3 py-2 text-xs italic text-slate-700 dark:border-teal-500/35 dark:bg-slate-800/90 dark:text-slate-100">
                                &ldquo;{regHeroMotto.trim()}&rdquo;
                              </p>
                            )}

                            <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                              <span className="rounded-full bg-white px-2.5 py-1 text-teal-800 ring-1 ring-teal-200 dark:bg-slate-800/90 dark:text-teal-200 dark:ring-teal-500/40">
                                Starting XP: 0
                              </span>
                              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-500/40">
                                Starter Coins: 25
                              </span>
                              <span className="rounded-full bg-white px-2.5 py-1 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800/90 dark:text-slate-200 dark:ring-slate-600">
                                First Zone: Origin Camp
                              </span>
                            </div>
                          </div>

                          <div className="sm:col-span-5">
                            <div className="overflow-hidden rounded-xl border border-teal-200/80 bg-white dark:border-teal-500/35 dark:bg-slate-900">
                              <Suspense
                                fallback={
                                  <div className="flex h-36 items-center justify-center text-xs text-teal-600 dark:text-teal-300">
                                    Warming Owl Egg...
                                  </div>
                                }
                              >
                                <OwlEvolution3D
                                  level={1}
                                  mode="card"
                                  showBadge={false}
                                  isolateCurrentStage
                                  reducedMotion={reducedMotion3D}
                                  className={reducedMotion3D ? 'w-full' : 'h-36 w-full'}
                                />
                              </Suspense>
                            </div>
                            <p className="mt-1.5 text-center font-game text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                              Phase 1 Egg · {regCompanionName.trim() || "Dr Who's-Who"}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setCreateStep(2)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Edit Look
                        </button>
                        <button
                          type="submit"
                          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 font-game text-xs font-bold uppercase tracking-wider text-white shadow-sm transition ${primaryButtonColor}`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Start My Career Buddy Adventure</span>
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              ) : authTab === 'register' && authRole === 'doctor' ? (
                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Full Name
                      </span>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(event) => setRegName(event.target.value)}
                        placeholder="e.g., Dr. Priya Patel"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Email Address
                      </span>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(event) => setRegEmail(event.target.value)}
                        placeholder="doctor@clinic.edu"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Clinical Credential
                      </span>
                      <input
                        type="text"
                        value={regGradeOrCred}
                        onChange={(event) => setRegGradeOrCred(event.target.value)}
                        placeholder="Clinical Career Mentor, Ed.D."
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Password
                      </span>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(event) => setRegPassword(event.target.value)}
                        placeholder="Create a secure password"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition ${primaryButtonColor}`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Create Career Doctor Account &amp; Enter Console
                  </button>
                </form>
              ) : (
                <div className="mt-5 space-y-5">
                  <form onSubmit={handleAuthSubmit} className="space-y-4">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Email Address
                      </span>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(event) => setLoginEmail(event.target.value)}
                        placeholder="you@school.edu"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Password
                      </span>
                      <input
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(event) => setLoginPassword(event.target.value)}
                        placeholder="Enter your password"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                    <button
                      type="submit"
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition ${primaryButtonColor}`}
                    >
                      Sign In as {authRole === 'doctor' ? 'Career Doctor' : 'Student Hero'}
                    </button>
                  </form>

                  {/* Demo Hero Quick Showcase (kept separate from fresh Level 1 saves) */}
                  <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-500/35 dark:bg-teal-950/35">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                          Interactive Mid-Quest Showcase
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-slate-800 dark:text-white">
                          Continue Demo Hero (Alex · Level 4 Mid-Quest)
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">
                          Explore a pre-populated career record without altering a fresh student profile.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={loadDemoHeroAccount}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-2 font-game text-xs font-bold text-teal-800 shadow-2xs transition hover:bg-teal-50 dark:border-teal-500/45 dark:bg-slate-800 dark:text-teal-200 dark:hover:bg-teal-500/20"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Launch Demo Hero
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 pb-20 pt-8 sm:pb-8 sm:pr-24 lg:pr-28 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex w-full max-w-[1760px] flex-col gap-6 sm:px-2 lg:px-6 xl:px-10">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-teal-200 bg-white dark:border-teal-500/40 dark:bg-slate-800">
                <img
                  src="/logo/owl-doctor.svg"
                  alt=""
                  className="h-full w-full object-contain"
                />
              </span>
              <div>
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Career Buddy
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Youth-safe career exploration for Grades 4–12
                </p>
              </div>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  className="transition hover:text-teal-700 dark:hover:text-teal-300"
                >
                  {link.label}
                </a>
              ))}
              {!isStandalonePwa && (
                <button
                  type="button"
                  onClick={() => setPwaPreview(true)}
                  className="transition hover:text-teal-700 dark:hover:text-teal-300"
                >
                  Preview Mobile App
                </button>
              )}
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={handleReturnToWorkspace}
                  className="font-bold text-teal-700 transition hover:text-teal-800 dark:text-teal-300 dark:hover:text-teal-200"
                >
                  Back to Workspace
                </button>
              ) : (
                <a
                  href="#auth"
                  className="font-bold text-teal-700 transition hover:text-teal-800 dark:text-teal-300 dark:hover:text-teal-200"
                >
                  Get Started
                </a>
              )}
            </nav>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-slate-100 pt-5 text-[11px] text-slate-500 sm:flex-row sm:items-center dark:border-slate-800 dark:text-slate-400">
            <p className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
              Ad-free, calm, and youth-safe AI guidance with zero countdown timers.
            </p>
            <p>Progress is saved locally in your browser during this preview.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

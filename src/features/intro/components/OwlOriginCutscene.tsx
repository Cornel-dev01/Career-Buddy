import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Feather,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { OwlSpeciesId } from '../../../shared/types/ecr';
import { OWL_ARTWORK_URLS, getOwlStoryPages } from '../owlIntroData';
import { storyNarrator } from '../storyNarrator';
import { soundEngine } from '../../../shared/utils/soundEngine';

interface OwlOriginCutsceneProps {
  species: OwlSpeciesId;
  heroName: string;
  companionName?: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onComplete: () => void;
}

const LEAF_PRESETS = [
  { left: '6%', size: '24px', dur: '13s', delay: '-2s', color: '#c9722c' },
  { left: '19%', size: '18px', dur: '16s', delay: '-7s', color: '#d89a3c' },
  { left: '42%', size: '22px', dur: '14.5s', delay: '-4s', color: '#b85c28' },
  { left: '68%', size: '20px', dur: '15.2s', delay: '-9s', color: '#c48332' },
  { left: '84%', size: '26px', dur: '12.6s', delay: '-1s', color: '#d37e31' },
  { left: '93%', size: '17px', dur: '17s', delay: '-11s', color: '#a85a2a' },
] as const;

const MOTE_PRESETS = [
  { left: '14%', top: '24%', size: '8px', dur: '6.5s', delay: '0s' },
  { left: '28%', top: '68%', size: '6px', dur: '8s', delay: '-2s' },
  { left: '52%', top: '18%', size: '10px', dur: '7.2s', delay: '-3s' },
  { left: '74%', top: '42%', size: '7px', dur: '9s', delay: '-1s' },
  { left: '88%', top: '72%', size: '9px', dur: '6.8s', delay: '-4s' },
] as const;

const AutumnLeafSvg: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 28 28" width="100%" height="100%" aria-hidden="true">
    <path
      d="M14 2 C19 6 25 11 21 19 C18 23 15 24 14 25 C13 24 10 23 7 19 C3 11 9 6 14 2 Z"
      fill={color}
      stroke="#5c3a1e"
      strokeWidth="1.2"
    />
    <path d="M14 5 L14 26" stroke="#5c3a1e" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M14 12 L9 16 M14 12 L19 16 M14 17 L10 20 M14 17 L18 20" stroke="#5c3a1e" strokeWidth="0.9" strokeLinecap="round" />
  </svg>
);

export const OwlOriginCutscene: React.FC<OwlOriginCutsceneProps> = ({
  species,
  heroName,
  companionName,
  soundEnabled,
  onToggleSound,
  onComplete,
}) => {
  const pages = useMemo(
    () => getOwlStoryPages(species, heroName, companionName),
    [species, heroName, companionName]
  );

  const [pageIndex, setPageIndex] = useState(0);
  const [isNarrating, setIsNarrating] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const visitedNarrationIdsRef = useRef<Set<string>>(new Set());

  const currentPage = pages[pageIndex];
  const isFirst = pageIndex === 0;
  const isLast = pageIndex === pages.length - 1;
  const imageUrl = OWL_ARTWORK_URLS[species];
  const isBarn = species === 'barn_owl';

  const handleFinish = useCallback(() => {
    storyNarrator.stop();
    setIsNarrating(false);
    // Mark all pages visited so narration never bleeds or repeats
    pages.forEach((p) => visitedNarrationIdsRef.current.add(p.id));
    soundEngine.wingFlap(soundEnabled);
    onComplete();
  }, [onComplete, pages, soundEnabled]);

  const handleNext = useCallback(() => {
    storyNarrator.stop();
    setIsNarrating(false);
    if (currentPage) {
      visitedNarrationIdsRef.current.add(currentPage.id);
    }
    if (isLast) {
      handleFinish();
      return;
    }
    setPageIndex((prev) => Math.min(pages.length - 1, prev + 1));
  }, [currentPage, handleFinish, isLast, pages.length]);

  const handlePrev = useCallback(() => {
    storyNarrator.stop();
    setIsNarrating(false);
    setPageIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleJumpToPage = useCallback(
    (idx: number) => {
      storyNarrator.stop();
      setIsNarrating(false);
      if (currentPage) {
        visitedNarrationIdsRef.current.add(currentPage.id);
      }
      setPageIndex(idx);
    },
    [currentPage]
  );

  // Stop narration immediately if user mutes or leaves cutscene
  useEffect(() => {
    if (!soundEnabled) {
      storyNarrator.stop();
      setIsNarrating(false);
    }
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      storyNarrator.stop();
    };
  }, []);

  // Gentle storybook chime + soft ASMR-style female voice narration (plays once per scene, never repeats once skipped/left)
  useEffect(() => {
    if (!soundEnabled) return;
    let followup = 0;
    switch (currentPage.soundCue) {
      case 'gentleHint':
        soundEngine.gentleHint(true);
        break;
      case 'heartRest':
        soundEngine.heartRest(true);
        break;
      case 'heartRestore':
        soundEngine.heartRestore(true);
        break;
      case 'phaseClear':
        soundEngine.phaseClear(true);
        break;
      case 'takeoff':
        soundEngine.wingFlap(true);
        followup = window.setTimeout(() => soundEngine.levelUp(true), 260);
        break;
    }

    // Do not repeat narration if the student has already heard or skipped this page
    if (visitedNarrationIdsRef.current.has(currentPage.id)) {
      return () => {
        if (followup) window.clearTimeout(followup);
      };
    }

    visitedNarrationIdsRef.current.add(currentPage.id);

    const speechParts: string[] = [currentPage.narration];
    currentPage.bubbles.forEach((b) => {
      speechParts.push(b.text);
    });
    if (!currentPage.showGiftBadge && currentPage.closingNote) {
      speechParts.push(currentPage.closingNote.replace(/^["“]|["”]$/g, ''));
    }
    const scriptText = speechParts.join(' ... ');

    const narrateDelay = window.setTimeout(() => {
      storyNarrator.speak(scriptText, {
        onStart: () => setIsNarrating(true),
        onEnd: () => setIsNarrating(false),
      });
    }, 320);

    return () => {
      if (followup) window.clearTimeout(followup);
      window.clearTimeout(narrateDelay);
      storyNarrator.stop();
      setIsNarrating(false);
    };
  }, [currentPage, pageIndex, soundEnabled]);

  // Initial focus inside cutscene dialog + Tab focus trap + arrow/Enter/Space/Escape keys
  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          const active = document.activeElement;
          if (!dialogRef.current.contains(active)) {
            e.preventDefault();
            first.focus();
            return;
          }
          if (e.shiftKey && (active === first || active === dialogRef.current)) {
            e.preventDefault();
            last.focus();
            return;
          }
          if (!e.shiftKey && active === last) {
            e.preventDefault();
            first.focus();
            return;
          }
        }
      }

      const target = e.target as HTMLElement | null;
      const onInteractive =
        target?.tagName === 'BUTTON' ||
        target?.tagName === 'A' ||
        target?.tagName === 'INPUT';

      if (e.key === 'Escape') {
        e.preventDefault();
        handleFinish();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && !onInteractive) {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleFinish, handleNext, handlePrev]);

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="cb-intro-overlay cb-intro-overlay--cutscene"
      role="dialog"
      aria-modal="true"
      aria-label={`The First Wind — ${isBarn ? 'Barn Owl' : 'Great Horned Owl'} origin story`}
    >
      <div className="cb-intro-backdrop-texture" aria-hidden="true" />

      {/* Drifting autumn oak leaves & warm dust motes */}
      <div className="cb-intro-atmosphere" aria-hidden="true">
        {LEAF_PRESETS.map((leaf, i) => (
          <div
            key={`leaf-${i}`}
            className="cb-intro-leaf"
            style={
              {
                '--leaf-left': leaf.left,
                '--leaf-size': leaf.size,
                '--leaf-dur': leaf.dur,
                '--leaf-delay': leaf.delay,
              } as React.CSSProperties
            }
          >
            <AutumnLeafSvg color={leaf.color} />
          </div>
        ))}
        {MOTE_PRESETS.map((mote, i) => (
          <div
            key={`mote-${i}`}
            className="cb-intro-mote"
            style={
              {
                '--mote-left': mote.left,
                '--mote-top': mote.top,
                '--mote-size': mote.size,
                '--mote-dur': mote.dur,
                '--mote-delay': mote.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className="cb-story-shell">
        {/* Top bar */}
        <header className="cb-story-topbar">
          <div className="cb-story-book-label">
            <BookOpen size={14} strokeWidth={2.3} aria-hidden="true" />
            <span>The First Wind</span>
            <span className="cb-story-hide-xs" aria-hidden="true">·</span>
            <span className="cb-story-hide-xs">
              {isBarn ? 'Barn Owl' : 'Great Horned Owl'}
            </span>
          </div>

          <div className="cb-story-topbar-actions">
            {isNarrating && soundEnabled && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50/90 px-2.5 py-1 text-[11px] font-semibold text-teal-800 backdrop-blur-xs"
                role="status"
                aria-live="polite"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-500" />
                <span className="cb-story-hide-xs">Narrating...</span>
              </span>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute story voice and sound' : 'Unmute story voice and sound'}
              title={soundEnabled ? 'Mute story voice and sound' : 'Unmute story voice and sound'}
              className="cb-story-chip-btn"
            >
              {soundEnabled ? (
                <Volume2 size={15} strokeWidth={2.2} aria-hidden="true" />
              ) : (
                <VolumeX size={15} strokeWidth={2.2} aria-hidden="true" />
              )}
              <span className="cb-story-hide-xs">{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={handleFinish}
              aria-label="Skip story and enter Origin Camp"
              className="cb-story-chip-btn"
            >
              <span>Skip</span>
              <SkipForward size={14} strokeWidth={2.3} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Comic / Manga Page Spread */}
        <article
          key={currentPage.id}
          className={`cb-story-spread ${currentPage.moodClass} ${currentPage.cameraClass}`}
        >
          {/* Left Panel: Watercolor Illustration */}
          <div className="cb-story-panel-art">
            <div className="cb-story-art-box">
              <div className="cb-intro-art-frame">
                <img
                  src={imageUrl}
                  alt={
                    isBarn
                      ? 'Barn Owl parent comforting its baby owl on an autumn branch'
                      : 'Great Horned Owl parent comforting its baby owl on an autumn branch'
                  }
                  className="cb-intro-art-img"
                  draggable={false}
                />
              </div>
              <div className="cb-story-mood-wash" aria-hidden="true" />
              <span className="cb-story-chapter-corner">{currentPage.chapterCode}</span>
              <span
                className={`cb-story-sfx cb-story-sfx--${currentPage.sfxTone}`}
                aria-hidden="true"
              >
                {currentPage.sfx}
              </span>
            </div>
          </div>

          {/* Right Panel: Story Narration & Expressive Speech Bubbles */}
          <div className="cb-story-panel-text">
            <h2 className="cb-story-title">{currentPage.title}</h2>
            <p className="cb-story-narration">{currentPage.narration}</p>

            <div className="cb-story-bubbles">
              {currentPage.bubbles.map((bubble, idx) => (
                <div
                  key={`${currentPage.id}-b-${idx}`}
                  className={`cb-bubble cb-bubble--${bubble.speaker} ${
                    bubble.tone === 'sad' ? 'cb-bubble--sad' : ''
                  } ${bubble.tone === 'bold' ? 'cb-bubble--bold' : ''} ${
                    idx > 0 ? 'cb-bubble--second' : ''
                  }`}
                >
                  <span className="cb-bubble-speaker">{bubble.speakerLabel}</span>
                  <p className="cb-bubble-text">&ldquo;{bubble.text}&rdquo;</p>
                </div>
              ))}
            </div>

            {currentPage.showGiftBadge && (
              <div
                className="cb-story-gift-pill"
                style={
                  {
                    '--gift-bg': isBarn ? '#f3e8ff' : '#e0f2fe',
                    '--gift-fg': isBarn ? '#5b21b6' : '#075985',
                  } as React.CSSProperties
                }
              >
                <Sparkles size={14} strokeWidth={2.3} aria-hidden="true" />
                <span>{currentPage.closingNote}</span>
              </div>
            )}

            {!currentPage.showGiftBadge && currentPage.closingNote && (
              <p className="cb-story-closing">{currentPage.closingNote}</p>
            )}
          </div>
        </article>

        {/* Bottom Navigation Bar */}
        <footer className="cb-story-controls">
          <div className="cb-story-nav-group">
            <button
              type="button"
              onClick={handlePrev}
              disabled={isFirst}
              className="cb-story-chip-btn"
              aria-label="Previous story page"
            >
              <ArrowLeft size={15} strokeWidth={2.4} aria-hidden="true" />
              <span>Back</span>
            </button>
          </div>

          <div className="cb-story-dots" role="tablist" aria-label="Story pages">
            {pages.map((p, idx) => {
              const active = idx === pageIndex;
              const done = idx < pageIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Go to page ${idx + 1}: ${p.title}`}
                  onClick={() => handleJumpToPage(idx)}
                  className={`cb-story-dot ${
                    active ? 'cb-story-dot--active' : done ? 'cb-story-dot--done' : ''
                  }`}
                />
              );
            })}
          </div>

          <div className="cb-story-nav-group">
            <button
              type="button"
              onClick={handleNext}
              className={`cb-story-primary-btn ${
                isLast ? 'cb-story-primary-btn--launch' : ''
              }`}
            >
              {isLast ? (
                <>
                  <Feather size={16} strokeWidth={2.4} aria-hidden="true" />
                  <span>{currentPage.ctaLabel ?? 'Take My First Flight!'}</span>
                </>
              ) : (
                <>
                  <span>Next</span>
                  <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

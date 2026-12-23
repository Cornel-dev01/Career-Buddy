import React, { useEffect, useRef } from 'react';
import { Coins, Eye, Feather, Heart, Sparkles, Zap } from 'lucide-react';
import type { OwlSpeciesId } from '../../../shared/types/ecr';
import { OWL_ARTWORK_URLS, OWL_PICKER_OPTIONS } from '../owlIntroData';
import { soundEngine } from '../../../shared/utils/soundEngine';

interface OwlSpeciesPickerProps {
  soundEnabled: boolean;
  onSelectSpecies: (species: OwlSpeciesId) => void;
}

const PerkIcon: React.FC<{ kind: 'speed' | 'coin' | 'radar' | 'insight' | 'heart' }> = ({
  kind,
}) => {
  switch (kind) {
    case 'speed':
      return <Zap size={13} strokeWidth={2.4} aria-hidden="true" />;
    case 'coin':
      return <Coins size={13} strokeWidth={2.4} aria-hidden="true" />;
    case 'radar':
      return <Eye size={13} strokeWidth={2.4} aria-hidden="true" />;
    case 'insight':
      return <Sparkles size={13} strokeWidth={2.4} aria-hidden="true" />;
    case 'heart':
      return <Heart size={13} strokeWidth={2.4} aria-hidden="true" />;
  }
};

export const OwlSpeciesPicker: React.FC<OwlSpeciesPickerProps> = ({
  soundEnabled,
  onSelectSpecies,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  // Preload both full-res watercolor illustrations so Scene 1 renders with zero flash
  useEffect(() => {
    const urls = [OWL_ARTWORK_URLS.great_horned, OWL_ARTWORK_URLS.barn_owl];
    urls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Move focus into the full-screen modal and keep Tab navigation trapped inside
  useEffect(() => {
    dialogRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (!dialogRef.current.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (active === first || active === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  const handleChoose = (species: OwlSpeciesId) => {
    soundEngine.click(soundEnabled);
    onSelectSpecies(species);
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="cb-intro-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cb-picker-heading"
    >
      <div className="cb-intro-backdrop-texture" aria-hidden="true" />

      <div className="cb-picker-shell">
        <header className="cb-picker-header">
          <span className="cb-picker-kicker">
            <Feather size={13} strokeWidth={2.4} aria-hidden="true" />
            Choose Your Wing
          </span>
          <h1 id="cb-picker-heading" className="cb-picker-title">
            Pick Your Story Owl
          </h1>
          <p className="cb-picker-subtitle">
            Each owl has its own heart-warming story and flight gift. You can customize look and gear later.
          </p>
        </header>

        <div className="cb-picker-grid">
          {OWL_PICKER_OPTIONS.map((option) => (
            <button
              key={option.profile.id}
              type="button"
              data-owl-choice={option.profile.id}
              onClick={() => handleChoose(option.profile.id)}
              className="cb-picker-card"
            >
              <div className="cb-picker-art-wrap">
                <div className="cb-intro-art-frame">
                  <img
                    src={option.imageUrl}
                    alt={option.imageAlt}
                    className="cb-intro-art-img"
                    draggable={false}
                  />
                </div>
                <span
                  className="cb-picker-build-pill"
                  style={{ backgroundColor: option.badgeColor }}
                >
                  {option.profile.buildTitle}
                </span>
              </div>

              <div className="cb-picker-body">
                <h2 className="cb-picker-species">{option.profile.name}</h2>
                <p className="cb-picker-flavor">{option.flavorLine}</p>

                <div className="cb-picker-perks">
                  {option.perkPills.map((pill) => (
                    <span
                      key={pill.label}
                      className="cb-picker-perk"
                      style={
                        {
                          '--perk-bg': option.accentSoft,
                          '--perk-border': option.accentBorder,
                          '--perk-fg': option.accentText,
                        } as React.CSSProperties
                      }
                    >
                      <PerkIcon kind={pill.kind} />
                      <span>{pill.label}</span>
                    </span>
                  ))}
                </div>

                <span
                  className="cb-picker-cta"
                  style={
                    {
                      '--cta-bg': option.buttonBg,
                      '--cta-hover': option.buttonHover,
                    } as React.CSSProperties
                  }
                >
                  {option.buttonLabel}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

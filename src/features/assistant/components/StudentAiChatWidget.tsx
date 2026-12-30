import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useMockStore } from '../../../shared/store/mockStore';
import { usePwa } from '../../../shared/pwa';
import { NavSectionId } from '../../../shared/types/ecr';
import {
  ChatMessage,
  askDrHootAssistant,
  buildSafeLearnerContext,
  createWelcomeMessage,
  getQuickPromptsForSection,
} from '../studentAssistantEngine';

const AI_ICON_SRC = '/logo/dr-whos-who-avatar.png';

export const StudentAiChatWidget: React.FC = () => {
  const { role, ecr, rewards, activeSection, authSession, tourActive, introStage, setActiveSection } =
    useMockStore(
      useShallow((s) => ({
        role: s.role,
        ecr: s.ecr,
        rewards: s.rewards,
        activeSection: s.activeSection,
        authSession: s.authSession,
        tourActive: s.tourActive,
        introStage: s.introStage,
        setActiveSection: s.setActiveSection,
      }))
    );
  const { isPwaMode, installPromptVisible } = usePwa();

  // AppShell renders HomePage whenever unauthenticated, so keep Dr Who's-Who aligned with home.
  const effectiveSection: NavSectionId = !authSession.isAuthenticated ? 'home' : activeSection;

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);

  const safeContext = useMemo(
    () => buildSafeLearnerContext(ecr, rewards, effectiveSection),
    [ecr, rewards, effectiveSection]
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(safeContext),
  ]);

  const quickPrompts = useMemo(
    () => getQuickPromptsForSection(effectiveSection),
    [effectiveSection]
  );

  const widgetContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Auto-scroll to latest message when opened or updated
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [isOpen, messages, isThinking]);

  // Focus input slightly after opening on desktop
  useEffect(() => {
    if (!isOpen) return;
    const id = window.setTimeout(() => {
      if (window.innerWidth >= 640) {
        inputRef.current?.focus();
      }
    }, 120);
    return () => window.clearTimeout(id);
  }, [isOpen]);

  // Close cleanly when the onboarding tour begins so overlays never collide
  useEffect(() => {
    if (tourActive) {
      setIsOpen(false);
    }
  }, [tourActive]);

  // Close cleanly on Escape or clicking/tapping outside the chat widget
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    const onPointerDownOutside = (e: PointerEvent) => {
      if (
        widgetContainerRef.current &&
        !widgetContainerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDownOutside, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDownOutside, true);
    };
  }, [isOpen]);

  // Strictly hide in Career Doctor clinical view, during full-screen owl intro,
  // on the mobile PWA login landing screen, or while the mobile install sheet is open.
  if (
    role !== 'learner' ||
    introStage !== null ||
    (isPwaMode && (!authSession.isAuthenticated || activeSection === 'home')) ||
    (installPromptVisible && !isOpen)
  ) {
    return null;
  }

  const handleSend = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isThinking) return;

    const studentMsg: ChatMessage = {
      id: `student-${Date.now()}`,
      sender: 'student',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, studentMsg];
    setMessages(nextHistory);
    setInput('');
    setIsThinking(true);

    try {
      const reply = await askDrHootAssistant(trimmed, safeContext, nextHistory);
      const botMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: reply.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        action: reply.action,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSend(input);
  };

  const handleReset = () => {
    if (isThinking) return;
    setMessages([createWelcomeMessage(safeContext)]);
  };

  const handleNavigate = (section: NavSectionId) => {
    setActiveSection(section);
    if (window.innerWidth < 640) {
      setIsOpen(false);
    }
  };

  return (
    <div
      ref={widgetContainerRef}
      className={`no-print pointer-events-none fixed right-3 z-40 flex flex-col items-end sm:right-5 ${
        isPwaMode
          ? 'bottom-[calc(6.75rem+env(safe-area-inset-bottom))]'
          : 'bottom-3 sm:bottom-5'
      }`}
    >
      {/* Compact Theme-Synced Student Chat Popover */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Dr Who's-Who AI student assistant"
          className={`cb-glass-chrome pointer-events-auto mb-3 flex w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] shadow-2xl transition-all sm:w-[385px] ${
            isPwaMode
              ? 'h-[min(450px,calc(100dvh-11.25rem-env(safe-area-inset-top)-env(safe-area-inset-bottom)))]'
              : 'h-[min(520px,calc(100dvh-5.5rem))]'
          }`}
        >
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between gap-1.5 border-b border-[var(--cb-border)] bg-gradient-to-r from-teal-600 to-cyan-600 px-3 py-2.5 text-white sm:gap-2 sm:px-4 sm:py-3">
            <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-sm ring-2 ring-white/50 sm:h-10 sm:w-10">
                <img
                  src={AI_ICON_SRC}
                  alt="Dr Who's-Who AI"
                  className="h-full w-full rounded-lg object-contain"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <h2 className="truncate font-display text-[13px] font-bold leading-tight text-white sm:text-sm">
                    Dr Who&apos;s-Who AI
                  </h2>
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-200" />
                </div>
                <p className="truncate text-[11px] text-white/90">
                  Your friendly career quest helper
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Start a fresh chat"
                aria-label="Start a fresh chat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/85 transition hover:bg-white/15 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize chat"
                aria-label="Close chat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/85 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Messages Feed */}
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[var(--cb-surface-alt)] px-3.5 py-3.5">
            {messages.map((msg) => {
              const isStudent = msg.sender === 'student';
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isStudent ? 'justify-end' : 'justify-start'}`}
                >
                  {!isStudent && (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--cb-border)] bg-white p-0.5 shadow-2xs">
                      <img
                        src={AI_ICON_SRC}
                        alt=""
                        className="h-full w-full rounded-md object-contain"
                      />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] space-y-2 rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs sm:text-[13px] ${
                      isStudent
                        ? 'rounded-br-md bg-teal-600 text-white'
                        : 'rounded-bl-md border border-[var(--cb-border)] bg-[var(--cb-surface)] text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>

                    {!isStudent && msg.action && (
                      <button
                        type="button"
                        onClick={() => handleNavigate(msg.action!.section)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/70 bg-teal-50 px-3 py-1 text-[11px] font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200 dark:hover:bg-teal-500/25"
                      >
                        {msg.action.label}
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}

                    <p
                      className={`text-[10px] ${
                        isStudent ? 'text-white/75 text-right' : 'text-slate-400 dark:text-slate-400'
                      }`}
                    >
                      {msg.timestamp}
                    </p>
                  </div>
                </div>
              );
            })}

            {isThinking && (
              <div className="flex items-end gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--cb-border)] bg-white p-0.5">
                  <img src={AI_ICON_SRC} alt="" className="h-full w-full rounded-md object-contain" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3.5 py-2.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-500" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Page-Aware Quick-Ask Starter Chips */}
          <div className="flex shrink-0 gap-1.5 overflow-x-auto border-t border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2">
            {quickPrompts.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={isThinking}
                onClick={() => void handleSend(chip.prompt)}
                className="shrink-0 rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-teal-500/20 dark:hover:text-teal-200"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="flex shrink-0 items-center gap-2 border-t border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Dr Who's-Who anything..."
              aria-label="Ask Dr Who's-Who a question"
              className="min-w-0 flex-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none sm:text-sm dark:text-white dark:placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Bottom-Right Cyber-Owl Launcher Button */}
      <div className="relative">
        <button
          type="button"
          data-tour="assistant-launcher"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Close Dr Who's-Who AI chat" : "Open Dr Who's-Who AI chat"}
          title={isOpen ? "Close Dr Who's-Who AI" : "Ask Dr Who's-Who AI"}
          className="peer pointer-events-auto relative flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-teal-400/80 bg-white p-1 shadow-lg shadow-teal-900/20 transition duration-200 hover:scale-105 hover:border-teal-300 hover:shadow-xl active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-teal-400/40 sm:h-16 sm:w-16 sm:p-1.5 dark:bg-slate-900 dark:shadow-black/50"
        >
          <img
            src={AI_ICON_SRC}
            alt="Dr Who's-Who AI"
            className="h-full w-full rounded-xl object-contain"
          />
          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-teal-600 text-white shadow-xs ring-2 ring-white dark:ring-slate-900">
            {isOpen ? (
              <X className="h-2.5 w-2.5" />
            ) : (
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
            )}
          </span>
        </button>

        {!isOpen && (
          <span className="pointer-events-none absolute bottom-full right-0 mb-2 hidden whitespace-nowrap rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)]/95 px-3 py-1.5 text-xs font-semibold text-slate-700 opacity-0 shadow-md backdrop-blur-xs transition duration-200 peer-hover:opacity-100 sm:inline-flex dark:text-slate-100">
            Ask Dr Who&apos;s-Who AI
          </span>
        )}
      </div>
    </div>
  );
};

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { INITIAL_ECR_DATA } from '../data/initialEcrData';
import { CURATED_CAREER_DATABASE } from '../data/careerDatabase';
import {
  CareerPossibilityReport,
  ConsultationSession,
  ElectronicCareerRecord,
  EmotionalMapping,
  IntakeResponses,
  NavSectionId,
  PrivateClinicalNote,
  RoadmapTrack,
  TaskStatus,
  UserRole,
} from '../types/ecr';

const cloneInitialEcr = (): ElectronicCareerRecord =>
  structuredClone(INITIAL_ECR_DATA);

export const ECR_STORAGE_KEY = 'career-doctor-ecr-store-v1';

interface MockEcrStoreState {
  role: UserRole;
  activeSection: NavSectionId;
  ecr: ElectronicCareerRecord;
  lastSavedAt: string;
  resetCount: number;

  // Navigation & Role
  setRole: (role: UserRole) => void;
  setActiveSection: (section: NavSectionId) => void;

  // Stage 1: Discovery
  updateEmotionalMapping: (
    updates: Partial<
      Pick<
        EmotionalMapping,
        | 'anxietyLevel'
        | 'confidenceLevel'
        | 'clarityLevel'
        | 'selectedMood'
        | 'learnerCheckinQuote'
      >
    >
  ) => void;
  saveDiscoveryFirstContact: (payload: {
    intake: Partial<IntakeResponses>;
    emotionalMapping: Partial<EmotionalMapping>;
  }) => void;
  addDiscoveryClinicalNote: (note: {
    category: PrivateClinicalNote['category'];
    riskTag: PrivateClinicalNote['riskTag'];
    content: string;
  }) => void;
  deleteDiscoveryClinicalNote: (noteId: string) => void;
  addEmotionalItem: (type: 'fear' | 'hope', text: string) => void;
  removeEmotionalItem: (type: 'fear' | 'hope', index: number) => void;

  // Stage 2: Diagnosis
  setMicroTaskStatus: (
    reportId: string,
    taskId: string,
    status: TaskStatus
  ) => void;
  cycleMicroTaskStatus: (reportId: string, taskId: string) => void;
  completeMicroTaskWithReflection: (
    reportId: string,
    taskId: string,
    reflection: string
  ) => void;
  toggleCareerShortlist: (reportId: string) => void;
  toggleCareerSelectedPath: (reportId: string) => void;
  publishDiagnosis: (payload: {
    diagnosticSummary: string;
    reports: CareerPossibilityReport[];
  }) => void;

  // Stage 3: Curriculum
  setModuleStatus: (moduleId: string, status: TaskStatus) => void;
  completeModuleSubmission: (
    moduleId: string,
    payload: {
      submittedReflection?: string;
      submittedProjectUrl?: string;
      quizScore?: number;
    }
  ) => void;
  toggleRoadmapMilestone: (milestoneId: string) => void;
  addPersonalRoadmapGoal: (payload: {
    monthNumber: number;
    track: RoadmapTrack;
    title: string;
    detail?: string;
  }) => void;
  deletePersonalRoadmapGoal: (milestoneId: string) => void;

  // Stage 4: Check-ins
  bookNextCheckin: (payload: {
    date: string;
    time: string;
    mode: 'Video Clinic' | 'In-Person Lab';
    agendaFocus: string;
  }) => void;
  submitPulseCheck: (payload: {
    moodLabel: string;
    anxiety: number;
    confidence: number;
    note: string;
  }) => void;
  courseCorrectRoadmap: (payload: {
    title: string;
    reason: string;
    swapModuleId?: string;
    replacementTitle?: string;
    replacementCareerTag?: string;
    pivotCareerId?: string;
  }) => void;
  toggleConsultationActionItem: (consultationId: string, actionId: string) => void;
  updateClinicalNote: (
    consultationId: string,
    updates: Partial<ConsultationSession['clinicalNotes']>
  ) => void;

  // Stage 5: Graduation
  toggleBursarySaved: (bursaryId: string) => void;

  // Demo Reset
  resetDemoData: () => void;
}

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  not_started: 'in_progress',
  in_progress: 'completed',
  completed: 'not_started',
};

const todayIso = () => new Date().toISOString().slice(0, 10);

export const useMockStore = create<MockEcrStoreState>()(
  persist(
    (set) => ({
      role: 'learner',
      activeSection: 'overview',
      ecr: cloneInitialEcr(),
      lastSavedAt: new Date().toISOString(),
      resetCount: 0,

      setRole: (role) => set({ role }),

      setActiveSection: (activeSection) => set({ activeSection }),

      updateEmotionalMapping: (updates) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            discovery: {
              ...state.ecr.discovery,
              emotionalMapping: {
                ...state.ecr.discovery.emotionalMapping,
                ...updates,
                lastUpdated: todayIso(),
              },
            },
          },
        })),

      saveDiscoveryFirstContact: ({ intake, emotionalMapping }) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            discovery: {
              ...state.ecr.discovery,
              status: 'completed',
              firstContactCompleted: true,
              intake: {
                ...state.ecr.discovery.intake,
                ...intake,
                intakeCompletedDate: todayIso(),
              },
              emotionalMapping: {
                ...state.ecr.discovery.emotionalMapping,
                ...emotionalMapping,
                lastUpdated: todayIso(),
              },
            },
          },
        })),

      addDiscoveryClinicalNote: ({ category, riskTag, content }) => {
        const trimmed = content.trim();
        if (!trimmed) return;
        const now = new Date();
        const stamp = `${now.toISOString().slice(0, 10)} ${now
          .toTimeString()
          .slice(0, 5)}`;
        set((state) => ({
          lastSavedAt: now.toISOString(),
          ecr: {
            ...state.ecr,
            discovery: {
              ...state.ecr.discovery,
              privateClinicalNotes: [
                {
                  id: `pn-${Date.now()}`,
                  createdAt: stamp,
                  author: state.ecr.learner.mentorName,
                  category,
                  riskTag,
                  content: trimmed,
                },
                ...state.ecr.discovery.privateClinicalNotes,
              ],
            },
          },
        }));
      },

      deleteDiscoveryClinicalNote: (noteId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            discovery: {
              ...state.ecr.discovery,
              privateClinicalNotes:
                state.ecr.discovery.privateClinicalNotes.filter(
                  (n) => n.id !== noteId
                ),
            },
          },
        })),

      addEmotionalItem: (type, text) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        set((state) => {
          const em = state.ecr.discovery.emotionalMapping;
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              discovery: {
                ...state.ecr.discovery,
                emotionalMapping: {
                  ...em,
                  recordedFears:
                    type === 'fear' ? [...em.recordedFears, trimmed] : em.recordedFears,
                  recordedHopes:
                    type === 'hope' ? [...em.recordedHopes, trimmed] : em.recordedHopes,
                  lastUpdated: todayIso(),
                },
              },
            },
          };
        });
      },

      removeEmotionalItem: (type, index) =>
        set((state) => {
          const em = state.ecr.discovery.emotionalMapping;
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              discovery: {
                ...state.ecr.discovery,
                emotionalMapping: {
                  ...em,
                  recordedFears:
                    type === 'fear'
                      ? em.recordedFears.filter((_, i) => i !== index)
                      : em.recordedFears,
                  recordedHopes:
                    type === 'hope'
                      ? em.recordedHopes.filter((_, i) => i !== index)
                      : em.recordedHopes,
                  lastUpdated: todayIso(),
                },
              },
            },
          };
        }),

      setMicroTaskStatus: (reportId, taskId, status) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            diagnosis: {
              ...state.ecr.diagnosis,
              reports: state.ecr.diagnosis.reports.map((report) =>
                report.id !== reportId
                  ? report
                  : {
                      ...report,
                      assignedExplorationMicroTasks:
                        report.assignedExplorationMicroTasks.map((task) =>
                          task.id === taskId ? { ...task, status } : task
                        ),
                    }
              ),
            },
          },
        })),

      cycleMicroTaskStatus: (reportId, taskId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            diagnosis: {
              ...state.ecr.diagnosis,
              reports: state.ecr.diagnosis.reports.map((report) =>
                report.id !== reportId
                  ? report
                  : {
                      ...report,
                      assignedExplorationMicroTasks:
                        report.assignedExplorationMicroTasks.map((task) =>
                          task.id === taskId
                            ? { ...task, status: NEXT_STATUS[task.status] }
                            : task
                        ),
                    }
              ),
            },
          },
        })),

      completeMicroTaskWithReflection: (reportId, taskId, reflection) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            diagnosis: {
              ...state.ecr.diagnosis,
              reports: state.ecr.diagnosis.reports.map((report) =>
                report.id !== reportId
                  ? report
                  : {
                      ...report,
                      assignedExplorationMicroTasks:
                        report.assignedExplorationMicroTasks.map((task) =>
                          task.id === taskId
                            ? {
                                ...task,
                                status: 'completed',
                                learnerReflection: reflection.trim(),
                                completedAt: todayIso(),
                              }
                            : task
                        ),
                    }
              ),
            },
          },
        })),

      toggleCareerShortlist: (reportId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            diagnosis: {
              ...state.ecr.diagnosis,
              reports: state.ecr.diagnosis.reports.map((report) =>
                report.id === reportId
                  ? { ...report, isShortlisted: !report.isShortlisted }
                  : report
              ),
            },
          },
        })),

      toggleCareerSelectedPath: (reportId) =>
        set((state) => {
          const target = state.ecr.diagnosis.reports.find((r) => r.id === reportId);
          if (!target) return state;

          const currentSelectedCount = state.ecr.diagnosis.reports.filter(
            (r) => r.isSelectedPath
          ).length;

          // Enforce 1-2 primary paths cleanly: if already at 2 and selecting a 3rd, replace the oldest unselected-last or allow up to 2
          const willSelect = !target.isSelectedPath;
          let updatedReports = state.ecr.diagnosis.reports.map((report) => {
            if (report.id === reportId) {
              return {
                ...report,
                isSelectedPath: willSelect,
                isShortlisted: willSelect ? true : report.isShortlisted,
              };
            }
            return report;
          });

          if (willSelect && currentSelectedCount >= 2) {
            // Keep max 2 primary paths by unselecting the earliest previously selected one
            let dropped = false;
            updatedReports = updatedReports.map((report) => {
              if (!dropped && report.id !== reportId && report.isSelectedPath) {
                dropped = true;
                return { ...report, isSelectedPath: false };
              }
              return report;
            });
          }

          const selectedReports = updatedReports.filter((r) => r.isSelectedPath);
          const selectedIds = selectedReports.map((r) => r.id);
          const subtitle =
            selectedReports.length > 0
              ? `Active Primary Path${selectedReports.length > 1 ? 's' : ''}: ${selectedReports
                  .map((r) => r.title)
                  .join(' + ')}`
              : 'Select 1 or 2 Primary Paths in Diagnosis to personalize this plan';

          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              diagnosis: {
                ...state.ecr.diagnosis,
                reports: updatedReports,
              },
              curriculum: {
                ...state.ecr.curriculum,
                selectedCareerIds: selectedIds,
                planSubtitle: subtitle,
              },
            },
          };
        }),

      publishDiagnosis: ({ diagnosticSummary, reports }) =>
        set((state) => {
          const selectedReports = reports.filter((r) => r.isSelectedPath);
          const selectedIds = selectedReports.map((r) => r.id);
          const subtitle =
            selectedReports.length > 0
              ? `Active Primary Path${selectedReports.length > 1 ? 's' : ''}: ${selectedReports
                  .map((r) => r.title)
                  .join(' + ')}`
              : state.ecr.curriculum.planSubtitle;

          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              diagnosis: {
                ...state.ecr.diagnosis,
                status: 'in_progress',
                publishedToLearner: true,
                publishedAt: todayIso(),
                diagnosedAt: todayIso(),
                diagnosticSummary: diagnosticSummary.trim(),
                reports: structuredClone(reports),
              },
              curriculum: {
                ...state.ecr.curriculum,
                selectedCareerIds: selectedIds,
                planSubtitle: subtitle,
              },
            },
          };
        }),

      setModuleStatus: (moduleId, status) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            curriculum: {
              ...state.ecr.curriculum,
              growthPlanModules: state.ecr.curriculum.growthPlanModules.map((mod) =>
                mod.id === moduleId ? { ...mod, status } : mod
              ),
              roadmapMilestones: state.ecr.curriculum.roadmapMilestones.map((ms) =>
                ms.linkedModuleId === moduleId
                  ? { ...ms, completed: status === 'completed' }
                  : ms
              ),
            },
          },
        })),

      completeModuleSubmission: (moduleId, payload) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            curriculum: {
              ...state.ecr.curriculum,
              growthPlanModules: state.ecr.curriculum.growthPlanModules.map((mod) =>
                mod.id === moduleId
                  ? {
                      ...mod,
                      status: 'completed',
                      ...payload,
                    }
                  : mod
              ),
              roadmapMilestones: state.ecr.curriculum.roadmapMilestones.map((ms) =>
                ms.linkedModuleId === moduleId ? { ...ms, completed: true } : ms
              ),
            },
          },
        })),

      toggleRoadmapMilestone: (milestoneId) =>
        set((state) => {
          const target = state.ecr.curriculum.roadmapMilestones.find(
            (m) => m.id === milestoneId
          );
          if (!target) return state;
          const nextCompleted = !target.completed;
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              curriculum: {
                ...state.ecr.curriculum,
                roadmapMilestones: state.ecr.curriculum.roadmapMilestones.map((ms) =>
                  ms.id === milestoneId ? { ...ms, completed: nextCompleted } : ms
                ),
                growthPlanModules: target.linkedModuleId
                  ? state.ecr.curriculum.growthPlanModules.map((mod) =>
                      mod.id === target.linkedModuleId
                        ? {
                            ...mod,
                            status: nextCompleted ? 'completed' : 'in_progress',
                          }
                        : mod
                    )
                  : state.ecr.curriculum.growthPlanModules,
              },
            },
          };
        }),

      addPersonalRoadmapGoal: ({ monthNumber, track, title, detail }) => {
        const trimmed = title.trim();
        if (!trimmed) return;
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            curriculum: {
              ...state.ecr.curriculum,
              roadmapMilestones: [
                ...state.ecr.curriculum.roadmapMilestones,
                {
                  id: `rm-personal-${Date.now()}`,
                  monthNumber,
                  track,
                  title: trimmed,
                  detail: detail?.trim() || 'Personal mini-goal added by Alex',
                  completed: false,
                  isPersonalGoal: true,
                },
              ],
            },
          },
        }));
      },

      deletePersonalRoadmapGoal: (milestoneId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            curriculum: {
              ...state.ecr.curriculum,
              roadmapMilestones: state.ecr.curriculum.roadmapMilestones.filter(
                (ms) => ms.id !== milestoneId
              ),
            },
          },
        })),

      bookNextCheckin: ({ date, time, mode, agendaFocus }) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            checkins: {
              ...state.ecr.checkins,
              nextScheduledSession: {
                date,
                time,
                mode,
                agendaFocus:
                  agendaFocus.trim() ||
                  state.ecr.checkins.nextScheduledSession.agendaFocus,
                bookedByLearner: true,
              },
            },
          },
        })),

      submitPulseCheck: ({ moodLabel, anxiety, confidence, note }) =>
        set((state) => {
          const today = todayIso();
          const currentTrend = state.ecr.checkins.trendHistory;
          const nextPoint = {
            month: 'Dec',
            anxiety,
            confidence,
            moodLabel,
            milestone: 'Pre-Session Pulse Check',
          };
          const updatedTrend = currentTrend.some((p) => p.month === 'Dec')
            ? currentTrend.map((p) => (p.month === 'Dec' ? nextPoint : p))
            : [...currentTrend, nextPoint];

          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              discovery: {
                ...state.ecr.discovery,
                emotionalMapping: {
                  ...state.ecr.discovery.emotionalMapping,
                  anxietyLevel: anxiety,
                  confidenceLevel: confidence,
                  selectedMood: moodLabel,
                  lastUpdated: today,
                },
              },
              checkins: {
                ...state.ecr.checkins,
                latestPulseCheck: {
                  moodLabel,
                  anxiety,
                  confidence,
                  note: note.trim(),
                  submittedAt: today,
                },
                trendHistory: updatedTrend,
              },
            },
          };
        }),

      courseCorrectRoadmap: ({
        title,
        reason,
        swapModuleId,
        replacementTitle,
        replacementCareerTag,
        pivotCareerId,
      }) =>
        set((state) => {
          const today = todayIso();
          let updatedReports = structuredClone(state.ecr.diagnosis.reports);

          if (pivotCareerId) {
            const existsInReports = updatedReports.some(
              (r) => r.id === pivotCareerId
            );
            if (!existsInReports) {
              const fromDb = CURATED_CAREER_DATABASE.find(
                (c) => c.id === pivotCareerId
              );
              if (fromDb) {
                updatedReports = [...updatedReports, structuredClone(fromDb)];
              }
            }
            updatedReports = updatedReports.map((r) => ({
              ...r,
              isSelectedPath: r.id === pivotCareerId,
              isShortlisted: r.id === pivotCareerId ? true : r.isShortlisted,
            }));
          }

          const selectedReports = updatedReports.filter((r) => r.isSelectedPath);
          const selectedCareerIds = selectedReports.map((r) => r.id);
          const activeCareerTitles = selectedReports.map((r) => r.title);

          const updatedModules = state.ecr.curriculum.growthPlanModules.map(
            (mod) => {
              if (swapModuleId && mod.id === swapModuleId && replacementTitle?.trim()) {
                return {
                  ...mod,
                  title: replacementTitle.trim(),
                  careerTag:
                    replacementCareerTag?.trim() ||
                    activeCareerTitles[0] ||
                    mod.careerTag,
                  description: `Course-corrected by Dr. Sarah: ${reason.trim()}`,
                  status: 'in_progress' as const,
                };
              }
              return mod;
            }
          );

          const existingVersions = state.ecr.checkins.roadmapVersions;
          const nextMinor = existingVersions.length;
          const nextVersionLabel = `v1.${nextMinor}`;

          const nextVersionEntry = {
            version: nextVersionLabel,
            date: today,
            author: state.ecr.learner.mentorName,
            title: title.trim() || 'Clinical Roadmap Course Correction',
            summary: reason.trim(),
            activeCareerTitles,
            changeType: 'course_correction' as const,
          };

          const subtitle =
            activeCareerTitles.length > 0
              ? `Course-Corrected (${nextVersionLabel}): ${activeCareerTitles.join(
                  ' + '
                )}`
              : state.ecr.curriculum.planSubtitle;

          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              diagnosis: {
                ...state.ecr.diagnosis,
                reports: updatedReports,
              },
              curriculum: {
                ...state.ecr.curriculum,
                selectedCareerIds,
                planSubtitle: subtitle,
                growthPlanModules: updatedModules,
              },
              checkins: {
                ...state.ecr.checkins,
                roadmapVersions: [...existingVersions, nextVersionEntry],
              },
            },
          };
        }),

      toggleConsultationActionItem: (consultationId, actionId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            checkins: {
              ...state.ecr.checkins,
              consultations: state.ecr.checkins.consultations.map((c) =>
                c.id !== consultationId
                  ? c
                  : {
                      ...c,
                      actionItems: c.actionItems.map((item) =>
                        item.id === actionId ? { ...item, done: !item.done } : item
                      ),
                    }
              ),
            },
          },
        })),

      updateClinicalNote: (consultationId, updates) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            checkins: {
              ...state.ecr.checkins,
              consultations: state.ecr.checkins.consultations.map((c) =>
                c.id !== consultationId
                  ? c
                  : {
                      ...c,
                      clinicalNotes: {
                        ...c.clinicalNotes,
                        ...updates,
                      },
                    }
              ),
            },
          },
        })),

      toggleBursarySaved: (bursaryId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            graduation: {
              ...state.ecr.graduation,
              careerToolkit: {
                ...state.ecr.graduation.careerToolkit,
                bursaryMatches:
                  state.ecr.graduation.careerToolkit.bursaryMatches.map((b) =>
                    b.id === bursaryId ? { ...b, saved: !b.saved } : b
                  ),
              },
            },
          },
        })),

      resetDemoData: () => {
        try {
          localStorage.removeItem(ECR_STORAGE_KEY);
        } catch {
          // Ignore storage unavailability
        }
        set((state) => ({
          ecr: cloneInitialEcr(),
          lastSavedAt: new Date().toISOString(),
          resetCount: state.resetCount + 1,
        }));
      },
    }),
    {
      name: ECR_STORAGE_KEY,
      version: 5,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        role: state.role,
        activeSection: state.activeSection,
        ecr: state.ecr,
        lastSavedAt: state.lastSavedAt,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<MockEcrStoreState>;
        const seed = cloneInitialEcr();
        const persistedEcr = persisted.ecr;
        if (!persistedEcr) {
          return { ...currentState, ...persisted, ecr: seed };
        }
        const mergedReports = (
          persistedEcr.diagnosis?.reports ?? seed.diagnosis.reports
        ).map((rep) => {
          const fallback = CURATED_CAREER_DATABASE.find((c) => c.id === rep.id);
          return {
            ...fallback,
            ...rep,
            industryOutlook: rep.industryOutlook ??
              fallback?.industryOutlook ?? {
                growthRate: '+10% projected growth',
                demandLevel: 'Fast Growing' as const,
                summary: 'Consistent demand across emerging interdisciplinary teams.',
                trends: ['Cross-functional collaboration'],
              },
          };
        });

        const mergedBursaries = (
          persistedEcr.graduation?.careerToolkit?.bursaryMatches ??
          seed.graduation.careerToolkit.bursaryMatches
        ).map((b) => {
          const fallback = seed.graduation.careerToolkit.bursaryMatches.find(
            (sb) => sb.id === b.id
          );
          return {
            ...fallback,
            ...b,
            category: b.category ?? fallback?.category ?? 'bursary',
            alignedCareerIds:
              b.alignedCareerIds ?? fallback?.alignedCareerIds ?? [],
            location: b.location ?? fallback?.location ?? 'National / Remote',
          };
        });

        return {
          ...currentState,
          ...persisted,
          ecr: {
            ...seed,
            ...persistedEcr,
            discovery: {
              ...seed.discovery,
              ...persistedEcr.discovery,
              intake: {
                ...seed.discovery.intake,
                ...persistedEcr.discovery?.intake,
              },
              emotionalMapping: {
                ...seed.discovery.emotionalMapping,
                ...persistedEcr.discovery?.emotionalMapping,
              },
              privateClinicalNotes:
                persistedEcr.discovery?.privateClinicalNotes ??
                seed.discovery.privateClinicalNotes,
            },
            diagnosis: {
              ...seed.diagnosis,
              ...persistedEcr.diagnosis,
              reports: mergedReports,
            },
            curriculum: {
              ...seed.curriculum,
              ...persistedEcr.curriculum,
              roadmapMilestones:
                persistedEcr.curriculum?.roadmapMilestones ??
                seed.curriculum.roadmapMilestones,
            },
            checkins: {
              ...seed.checkins,
              ...persistedEcr.checkins,
              nextScheduledSession: {
                ...seed.checkins.nextScheduledSession,
                ...persistedEcr.checkins?.nextScheduledSession,
              },
              latestPulseCheck:
                persistedEcr.checkins?.latestPulseCheck ??
                seed.checkins.latestPulseCheck,
              roadmapVersions:
                persistedEcr.checkins?.roadmapVersions ??
                seed.checkins.roadmapVersions,
            },
            graduation: {
              ...seed.graduation,
              ...persistedEcr.graduation,
              careerToolkit: {
                ...seed.graduation.careerToolkit,
                ...persistedEcr.graduation?.careerToolkit,
                bursaryMatches: mergedBursaries,
              },
            },
          },
        };
      },
    }
  )
);

export function computeEcrMetrics(ecr: ElectronicCareerRecord) {
  const modules = ecr.curriculum.growthPlanModules;
  const completedModules = modules.filter((m) => m.status === 'completed').length;
  const inProgressModules = modules.filter((m) => m.status === 'in_progress').length;
  const curriculumPercent = Math.round((completedModules / Math.max(modules.length, 1)) * 100);

  const allMicroTasks = ecr.diagnosis.reports.flatMap(
    (r) => r.assignedExplorationMicroTasks
  );
  const completedMicroTasks = allMicroTasks.filter((t) => t.status === 'completed').length;

  const earnedXp = modules
    .filter((m) => m.status === 'completed')
    .reduce((sum, m) => sum + m.xpReward, 0);

  const unlockedBadges = ecr.graduation.achievements.filter((a) => a.unlocked).length;

  return {
    completedModules,
    inProgressModules,
    totalModules: modules.length,
    curriculumPercent,
    completedMicroTasks,
    totalMicroTasks: allMicroTasks.length,
    earnedXp,
    unlockedBadges,
    totalBadges: ecr.graduation.achievements.length,
  };
}

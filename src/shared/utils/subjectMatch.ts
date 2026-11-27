import { ElectronicCareerRecord, RequiredSubject } from '../types/ecr';

export interface SubjectGapEvaluation {
  subject: string;
  targetGrade: string;
  recommendedTier: string;
  importance: 'core' | 'recommended';
  status: 'matched' | 'in_progress' | 'gap';
  currentGradeLabel: string;
  note: string;
}

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();

function subjectMatches(a: string, b: string): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return false;
  if (na === nb || na.includes(nb) || nb.includes(na)) return true;

  // Handle common aliases such as Visual Arts & Design vs Visual Arts / Design
  const tokensA = na.split(/\s+/).filter((t) => t.length > 2);
  const tokensB = nb.split(/\s+/).filter((t) => t.length > 2);
  const overlap = tokensA.filter((t) => tokensB.includes(t));
  return overlap.length >= 1 && (overlap.includes('mathematics') || overlap.includes('sciences') || overlap.includes('arts') || overlap.includes('design') || overlap.includes('english'));
}

export function evaluateSubjectMatches(
  required: RequiredSubject[],
  ecr: ElectronicCareerRecord
): SubjectGapEvaluation[] {
  const loved = ecr.discovery.intake.favoriteSubjects;
  const currentRecs = ecr.curriculum.subjectRecommendations;

  return required.map((req) => {
    const recMatch = currentRecs.find((r) => subjectMatches(r.subject, req.subject));
    const lovedMatch = loved.find((s) => subjectMatches(s, req.subject));

    if (recMatch) {
      const currentNum = parseInt(recMatch.currentGrade, 10);
      const targetNum = parseInt(req.targetGrade, 10);
      const needsLift = !Number.isNaN(currentNum) && !Number.isNaN(targetNum) && currentNum < targetNum;

      return {
        subject: req.subject,
        targetGrade: req.targetGrade,
        recommendedTier: req.recommendedTier,
        importance: req.importance,
        status: needsLift ? 'in_progress' : 'matched',
        currentGradeLabel: `Current: ${recMatch.currentGrade}`,
        note: needsLift
          ? `Enrolled — aim to lift from ${recMatch.currentGrade} to ${req.targetGrade}`
          : `Strong match (${recMatch.currentGrade} meets/near ${req.targetGrade} target)`,
      };
    }

    if (lovedMatch) {
      return {
        subject: req.subject,
        targetGrade: req.targetGrade,
        recommendedTier: req.recommendedTier,
        importance: req.importance,
        status: 'matched',
        currentGradeLabel: 'In favorite subjects',
        note: `Aligned with Alex's current strengths (${lovedMatch})`,
      };
    }

    return {
      subject: req.subject,
      targetGrade: req.targetGrade,
      recommendedTier: req.recommendedTier,
      importance: req.importance,
      status: 'gap',
      currentGradeLabel: 'Not yet in active track',
      note: 'Subject gap — confirm Grade 11 elective or bridging plan with Dr. Sarah',
    };
  });
}

import type { ECRStageId } from '../types/ecr';

export type A2AAudience = 'learner' | 'doctor_only';

export type A2APart =
  | { type: 'text'; text: string }
  | { type: 'data'; data: Record<string, unknown> }
  | {
      type: 'file';
      file: {
        name: string;
        mimeType: string;
        uri?: string;
        bytesBase64?: string;
      };
    };

export interface A2AMessage {
  role: 'user' | 'agent';
  parts: A2APart[];
}

export interface A2AArtifact {
  id: string;
  name: string;
  audience: A2AAudience;
  parts: A2APart[];
  createdAt: string;
}

export interface AgentSkill {
  id: string;
  name: string;
  description: string;
  tags: string[];
}

export interface AgentCard {
  id: string;
  name: string;
  description: string;
  version: string;
  url: string;
  capabilities: {
    streaming: boolean;
    pushNotifications: boolean;
  };
  skills: AgentSkill[];
}

export type A2ATaskStatus =
  | 'submitted'
  | 'working'
  | 'input-required'
  | 'completed'
  | 'failed';

export interface A2ATask {
  id: string;
  sessionId: string;
  agentId: string;
  skillId: string;
  transportMode: 'local_dummy' | 'http_backend';
  status: A2ATaskStatus;
  summary: string;
  createdAt: string;
  updatedAt: string;
  artifacts: A2AArtifact[];
  delegatedTasks?: A2ATask[];
}

export interface A2ATaskSendParams {
  id: string;
  sessionId: string;
  agentId: string;
  skillId: string;
  message: A2AMessage;
  metadata?: Record<string, unknown>;
}

/**
 * Verbatim student answer packet captured without rewriting or injecting canned defaults.
 */
export interface LearnerEvidenceEntry {
  id: string;
  stageId: ECRStageId;
  promptId: string;
  promptLabel: string;
  rawText: string;
  tags?: string[];
  voiceTranscripts?: string[];
  voiceDurationSec?: number;
  capturedAt: string;
}

export interface AiDoctorGuidanceCard {
  headline: string;
  message: string;
  quotedSignals: string[];
  followUpPrompt?: string;
  updatedAt: string;
  transportMode: 'local_dummy' | 'http_backend';
}

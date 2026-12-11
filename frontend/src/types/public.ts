export type Language = 'en' | 'ta';

export type EpistemicTag =
  | 'VERIFIED_FACT'
  | 'RESEARCH_FINDING'
  | 'USER_OBSERVATION'
  | 'PROPOSED_FEATURE'
  | 'DESIGN_ASSUMPTION';

export interface BilingualText {
  en: string;
  ta: string;
}

export interface ResearchSource {
  id: string;
  institution: string;
  title: string;
  domain: string;
  url: string;
  dateNote: string;
  classification: EpistemicTag;
  summary: string;
}

export interface PipelineStage {
  id: number;
  code: string;
  title: BilingualText;
  subtitle: BilingualText;
  inputs: string[];
  processing: string;
  outputs: string[];
  safetyGuard: string;
  sampleScenarioValue: Record<'normal' | 'pournami' | 'ritual_pause' | 'sensor_fault', {
    metricLabel: string;
    metricValue: string;
    status: 'NORMAL' | 'SLOW' | 'STOPPED' | 'RITUAL_PAUSE' | 'SENSOR_FAILURE';
    recommendation: 'CONTINUE' | 'REDUCE' | 'PAUSE' | 'MANUAL_REVIEW';
    operatorNote: string;
  }>;
}

import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Lightbulb,
  OctagonAlert,
  ShieldCheck,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import type { EpistemicTag } from '../../types/public';

const EPISTEMIC_META: Record<
  EpistemicTag,
  { label: string; labelTa: string; classes: string; icon: typeof ShieldCheck }
> = {
  VERIFIED_FACT: {
    label: 'Verified Fact',
    labelTa: 'சரிபார்க்கப்பட்ட தகவல்',
    classes: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    icon: ShieldCheck,
  },
  RESEARCH_FINDING: {
    label: 'Research Finding',
    labelTa: 'ஆய்வு முடிவு',
    classes: 'bg-blue-50 text-blue-900 border-blue-300',
    icon: BookOpen,
  },
  USER_OBSERVATION: {
    label: 'User-Reported Observation',
    labelTa: 'கள ஆய்வுக் கருதுகோள்',
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    icon: Compass,
  },
  PROPOSED_FEATURE: {
    label: 'Proposed Feature',
    labelTa: 'முன்மொழியப்பட்ட அம்சம்',
    classes: 'bg-maroon-50 text-maroon-900 border-maroon-200',
    icon: Lightbulb,
  },
  DESIGN_ASSUMPTION: {
    label: 'Engineering Assumption',
    labelTa: 'பொறியியல் அனுமானம்',
    classes: 'bg-stonebg-100 text-ink-900 border-stonebg-300',
    icon: SlidersHorizontal,
  },
};

export function EpistemicBadge({
  tag,
  language = 'en',
}: {
  tag: EpistemicTag;
  language?: 'en' | 'ta';
}) {
  const meta = EPISTEMIC_META[tag];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${meta.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className={language === 'ta' ? 'font-tamil' : ''}>
        {language === 'ta' ? meta.labelTa : meta.label}
      </span>
    </span>
  );
}

export type OperationalStatus =
  | 'NORMAL'
  | 'SLOW'
  | 'STOPPED'
  | 'RITUAL_PAUSE'
  | 'SENSOR_FAILURE';

const STATUS_META: Record<
  OperationalStatus,
  { label: string; classes: string; icon: typeof CheckCircle2 }
> = {
  NORMAL: {
    label: 'NORMAL FLOW',
    classes: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    icon: CheckCircle2,
  },
  SLOW: {
    label: 'SLOW MOVEMENT',
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    icon: AlertTriangle,
  },
  STOPPED: {
    label: 'UNEXPECTED STOPPAGE',
    classes: 'bg-red-50 text-red-900 border-red-300',
    icon: OctagonAlert,
  },
  RITUAL_PAUSE: {
    label: 'PLANNED RITUAL PAUSE',
    classes: 'bg-blue-50 text-blue-900 border-blue-300',
    icon: Clock,
  },
  SENSOR_FAILURE: {
    label: 'SENSOR FAILURE (FALLBACK)',
    classes: 'bg-zinc-100 text-zinc-900 border-zinc-400',
    icon: WifiOff,
  },
};

export function StatusIndicatorBadge({ status }: { status: OperationalStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold tracking-wide ${meta.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

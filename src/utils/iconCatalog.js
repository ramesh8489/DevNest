import {
  Atom,
  Bot,
  Boxes,
  Briefcase,
  Code2,
  Database,
  Globe,
  GraduationCap,
  Layers,
  Leaf,
  MessageSquare,
  Music,
  Rocket,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  Video,
} from 'lucide-react';
import { PROJECT_ICON_GRADIENTS } from './constants.js';

export const PROJECT_ICON_OPTIONS = [
  { key: '', label: 'Auto', Component: Boxes },
  { key: 'globe', label: 'Web', Component: Globe },
  { key: 'bot', label: 'AI / Bot', Component: Bot },
  { key: 'code', label: 'Code', Component: Code2 },
  { key: 'layers', label: 'Stack', Component: Layers },
  { key: 'smartphone', label: 'Mobile', Component: Smartphone },
  { key: 'terminal', label: 'CLI', Component: Terminal },
  { key: 'database', label: 'Data', Component: Database },
  { key: 'rocket', label: 'Launch', Component: Rocket },
  { key: 'video', label: 'Video', Component: Video },
  { key: 'message', label: 'Chat', Component: MessageSquare },
  { key: 'briefcase', label: 'Work', Component: Briefcase },
  { key: 'leaf', label: 'Eco / Agri', Component: Leaf },
  { key: 'graduation', label: 'Edu', Component: GraduationCap },
  { key: 'shield', label: 'Security', Component: Shield },
  { key: 'music', label: 'Media', Component: Music },
  { key: 'sparkles', label: 'Creative', Component: Sparkles },
];

const ICON_MAP = Object.fromEntries(
  PROJECT_ICON_OPTIONS.filter((item) => item.key).map((item) => [
    item.key,
    item.Component,
  ])
);

export function resolveProjectGlyph(iconKey, category) {
  if (iconKey && ICON_MAP[iconKey]) {
    return ICON_MAP[iconKey];
  }
  const normalized = String(category || '').toLowerCase();
  if (normalized.includes('ai') || normalized.includes('machine')) return Bot;
  if (
    normalized.includes('mobile') ||
    normalized.includes('android') ||
    normalized.includes('ios')
  ) {
    return Smartphone;
  }
  if (normalized.includes('react')) return Atom;
  if (normalized.includes('django')) return Code2;
  if (normalized.includes('full')) return Layers;
  if (normalized.includes('web')) return Globe;
  return Boxes;
}

export function resolveIconGradient(iconColor, categoryGradient) {
  if (iconColor) {
    const match = PROJECT_ICON_GRADIENTS.find((g) => g.value === iconColor);
    if (match && match.gradient) {
      return match.gradient;
    }
  }
  return categoryGradient;
}

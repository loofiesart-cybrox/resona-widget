import type { MoodId } from './types';

export interface MoodSpec {
  id: MoodId;
  label: string;
  accent: string;
  inkOnAccent: string;
  subtitle: string;
  folderCode: string;
}

export const MOODS: MoodSpec[] = [
  {
    id: 'hyped',
    label: 'Hyped',
    accent: '#FF6B4A',
    inkOnAccent: '#0D0E10',
    subtitle: 'Fired up & electric',
    folderCode: '01',
  },
  {
    id: 'happy',
    label: 'Happy',
    accent: '#E598D8',
    inkOnAccent: '#0D0E10',
    subtitle: 'Sunlit & light-hearted',
    folderCode: '02',
  },
  {
    id: 'chill',
    label: 'Chill',
    accent: '#45C486',
    inkOnAccent: '#0D0E10',
    subtitle: 'Unbothered & steady',
    folderCode: '03',
  },
  {
    id: 'loved',
    label: 'Loved',
    accent: '#F2B857',
    inkOnAccent: '#0D0E10',
    subtitle: 'Warm & golden hour',
    folderCode: '04',
  },
  {
    id: 'sad',
    label: 'Sad',
    accent: '#7BA4D9',
    inkOnAccent: '#0D0E10',
    subtitle: 'Rainy & reflective',
    folderCode: '05',
  },
  {
    id: 'lonely',
    label: 'Lonely',
    accent: '#5B7BFF',
    inkOnAccent: '#F8F9FA',
    subtitle: 'Late-night stillness',
    folderCode: '06',
  },
  {
    id: 'angry',
    label: 'Angry',
    accent: '#FF4D6D',
    inkOnAccent: '#F8F9FA',
    subtitle: 'Sharp & high-voltage',
    folderCode: '07',
  },
  {
    id: 'stressed',
    label: 'Stressed',
    accent: '#C7F25A',
    inkOnAccent: '#0D0E10',
    subtitle: 'Restless & wired',
    folderCode: '08',
  },
];

export const MOOD_MAP: Record<MoodId, MoodSpec> = MOODS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MoodId, MoodSpec>,
);

export interface BudgetStop {
  label: string;
  value: number | null;
}

export const BUDGET_STOPS: BudgetStop[] = [
  { label: '$35', value: 35 },
  { label: '$75', value: 75 },
  { label: '$150', value: 150 },
  { label: '$350', value: 350 },
  { label: '$1000', value: 1000 },
  { label: 'Any', value: null },
];

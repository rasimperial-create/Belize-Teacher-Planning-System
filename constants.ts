/**
 * Belize Teacher Planning System Constants
 */

export const GRADES = [
  'Infant 1', 'Infant 2',
  'Standard 1', 'Standard 2', 'Standard 3',
  'Standard 4', 'Standard 5', 'Standard 6'
] as const;

export const CYCLES = ['Cycle 1', 'Cycle 2', 'Cycle 3', 'Cycle 4'] as const;

export const SUBJECTS = [
  'Mathematics',
  'Language Arts',
  'Science and Technology',
  'Belizean Studies',
  'Spanish',
  'Health & Family Life Education (HFLE)',
  'Information Technology',
  'Expressive Arts'
] as const;

export const DEFAULT_CALENDAR = {
  year: '2025-2026',
  startDate: '2025-09-01',
  endDate: '2026-06-30',
  cycles: {
    'Cycle 1': { startDate: '2025-09-01', endDate: '2025-11-15' },
    'Cycle 2': { startDate: '2025-11-16', endDate: '2026-01-31' },
    'Cycle 3': { startDate: '2026-02-01', endDate: '2026-04-15' },
    'Cycle 4': { startDate: '2026-04-16', endDate: '2026-06-30' },
  },
  holidays: [
    { date: '2025-09-10', name: 'St. George\'s Caye Day', type: 'Holiday' as const },
    { date: '2025-09-21', name: 'Independence Day', type: 'Holiday' as const },
    { date: '2025-10-13', name: 'Indigenous Peoples\' Resistance Day', type: 'Holiday' as const },
    { date: '2025-11-19', name: 'Garifuna Settlement Day', type: 'Holiday' as const },
    { date: '2025-12-25', name: 'Christmas Day', type: 'Holiday' as const },
    { date: '2025-12-26', name: 'Boxing Day', type: 'Holiday' as const },
    { date: '2026-01-01', name: 'New Year\'s Day', type: 'Holiday' as const },
    { date: '2026-03-09', name: 'National Heroes and Benefactors Day', type: 'Holiday' as const },
    { date: '2026-04-03', name: 'Good Friday', type: 'Holiday' as const },
    { date: '2026-04-04', name: 'Holy Saturday', type: 'Holiday' as const },
    { date: '2026-04-06', name: 'Easter Monday', type: 'Holiday' as const },
    { date: '2026-05-01', name: 'Labour Day', type: 'Holiday' as const },
    { date: '2026-05-25', name: 'Sovereign\'s Day', type: 'Holiday' as const },
  ]
};

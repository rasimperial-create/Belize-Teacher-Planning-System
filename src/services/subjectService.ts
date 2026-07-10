import { SUBJECTS } from '../constants';

/**
 * Standardizes subject names to enforce a single source of truth.
 * Standard list:
 * - Mathematics
 * - Language Arts
 * - Science and Technology
 * - Belizean Studies
 * - Spanish
 * - Health & Family Life Education (HFLE)
 * - Information Technology
 * - Expressive Arts
 */
export function normalizeSubject(subject: string | null | undefined): string {
  if (!subject) return 'Unassigned Curriculum';
  
  const clean = subject.trim().toLowerCase()
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ');
  
  // Mathematics
  if (
    clean === 'math' || 
    clean === 'maths' || 
    clean === 'mathematics' || 
    clean === 'mathematica' || 
    clean.includes('maths') || 
    clean.includes('mathematics') ||
    clean === 'm'
  ) {
    return 'Mathematics';
  }
  
  // Language Arts
  if (
    clean === 'english' || 
    clean === 'ela' || 
    clean === 'reading' || 
    clean === 'writing' || 
    clean.includes('language arts') || 
    clean.includes('english language') ||
    clean.includes('languagearts') ||
    clean.includes('lang arts') ||
    clean === 'la'
  ) {
    return 'Language Arts';
  }
  
  // Science and Technology
  if (
    clean === 'science' || 
    clean.includes('science and technology') || 
    clean.includes('science & technology') || 
    clean.includes('science')
  ) {
    return 'Science and Technology';
  }
  
  // Belizean Studies
  if (
    clean === 'social studies' || 
    clean.includes('social studies') || 
    clean.includes('social science') || 
    clean.includes('belizean') ||
    clean.includes('belize') ||
    clean === 'history' || 
    clean === 'geography'
  ) {
    return 'Belizean Studies';
  }
  
  // Spanish
  if (clean === 'spanish' || clean === 'español' || clean === 'espanol' || clean.includes('spanish') || clean.includes('espanol')) {
    return 'Spanish';
  }
  
  // HFLE
  if (
    clean === 'hfle' || 
    clean.includes('health') || 
    clean.includes('family life') || 
    clean.includes('family_life') ||
    clean.includes('h.f.l.e') ||
    clean.includes('hfle')
  ) {
    return 'Health & Family Life Education (HFLE)';
  }
  
  // Information Technology
  if (
    clean === 'it' || 
    clean === 'ict' || 
    clean.includes('information technology') || 
    clean.includes('info tech') || 
    clean.includes('infotech') ||
    clean.includes('computer') ||
    clean.includes('technology')
  ) {
    return 'Information Technology';
  }

  // Expressive Arts
  if (
    clean === 'expressive arts' ||
    clean.includes('expressive arts') ||
    clean.includes('expressive art') ||
    clean.includes('arts') ||
    clean === 'art'
  ) {
    return 'Expressive Arts';
  }

  // Check if it's already one of our exact SUBJECTS
  const matched = SUBJECTS.find(s => s.toLowerCase() === clean);
  if (matched) return matched;
  
  return 'Unassigned Curriculum';
}

/**
 * Automatically match uploaded curriculum guides to grades based on file name.
 * Example: standard4_math.pdf -> Standard 4
 */
export function matchGradeFromFileName(fileName: string): import('../types').Grade | null {
  if (!fileName) return null;
  const name = fileName.toLowerCase().replace(/[\s_-]+/g, '');
  
  if (name.includes('infant1') || name.includes('inf1') || name.includes('grade1') || name.includes('infantone')) {
    return 'Infant 1';
  }
  if (name.includes('infant2') || name.includes('inf2') || name.includes('grade2') || name.includes('infanttwo')) {
    return 'Infant 2';
  }
  if (name.includes('standard1') || name.includes('std1') || name.includes('stdone') || name.includes('standardone')) {
    return 'Standard 1';
  }
  if (name.includes('standard2') || name.includes('std2') || name.includes('stdtwo') || name.includes('standardtwo')) {
    return 'Standard 2';
  }
  if (name.includes('standard3') || name.includes('std3') || name.includes('stdthree') || name.includes('standardthree')) {
    return 'Standard 3';
  }
  if (name.includes('standard4') || name.includes('std4') || name.includes('stdfour') || name.includes('standardfour')) {
    return 'Standard 4';
  }
  if (name.includes('standard5') || name.includes('std5') || name.includes('stdfive') || name.includes('standardfive')) {
    return 'Standard 5';
  }
  if (name.includes('standard6') || name.includes('std6') || name.includes('stdsix') || name.includes('standardsix')) {
    return 'Standard 6';
  }
  
  // Try generic matching with numbers
  const standardMatch = name.match(/standard(\d)/);
  if (standardMatch) {
    const num = parseInt(standardMatch[1]);
    if (num >= 1 && num <= 6) {
      return `Standard ${num}` as import('../types').Grade;
    }
  }
  const stdMatch = name.match(/std(\d)/);
  if (stdMatch) {
    const num = parseInt(stdMatch[1]);
    if (num >= 1 && num <= 6) {
      return `Standard ${num}` as import('../types').Grade;
    }
  }
  const gradeMatch = name.match(/grade(\d)/);
  if (gradeMatch) {
    const num = parseInt(gradeMatch[1]);
    if (num === 1) return 'Infant 1';
    if (num === 2) return 'Infant 2';
    if (num >= 3 && num <= 8) {
      return `Standard ${num - 2}` as import('../types').Grade;
    }
  }
  
  return null;
}

/**
 * Automatically match uploaded curriculum guides to subjects based on file name.
 * Example: grade4_mathematics.pdf -> Mathematics
 */
export function matchSubjectFromFileName(fileName: string): string {
  if (!fileName) return 'Unassigned Curriculum';
  const name = fileName.toLowerCase();
  
  if (name.includes('math') || name.includes('mathematics')) {
    return 'Mathematics';
  }
  if (
    name.includes('language arts') || 
    name.includes('language_arts') || 
    name.includes('english') || 
    name.includes('ela') ||
    name.includes('langarts')
  ) {
    return 'Language Arts';
  }
  if (name.includes('science')) {
    return 'Science and Technology';
  }
  if (
    name.includes('social studies') || 
    name.includes('social_studies') || 
    name.includes('socialstudies') ||
    name.includes('belize') ||
    name.includes('belizean')
  ) {
    return 'Belizean Studies';
  }
  if (name.includes('spanish') || name.includes('espanol') || name.includes('español')) {
    return 'Spanish';
  }
  if (
    name.includes('hfle') || 
    name.includes('health') || 
    name.includes('family life') || 
    name.includes('family_life') ||
    name.includes('familylife')
  ) {
    return 'Health & Family Life Education (HFLE)';
  }
  if (
    name.includes('it') || 
    name.includes('ict') || 
    name.includes('computer') || 
    name.includes('technology') ||
    name.includes('infotech')
  ) {
    return 'Information Technology';
  }
  if (
    name.includes('expressive') ||
    name.includes('art')
  ) {
    return 'Expressive Arts';
  }
  
  return 'Unassigned Curriculum';
}

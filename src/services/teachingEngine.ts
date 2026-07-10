import { 
  CurriculumEntry, 
  AcademicCalendar, 
  PacingMap, 
  LessonPlan, 
  NextLessonRecommendation, 
  Grade, 
  Cycle,
  PacingWeek
} from '../types';
import { differenceInWeeks, parseISO, isWithinInterval, addDays, format, isWeekend, isSameDay } from 'date-fns';

/**
 * Teaching Engine Service
 * 
 * Automatically determines the current teaching position and recommends the next lesson to plan.
 */

export const getTeachingPosition = (calendar: AcademicCalendar, date: Date = new Date()) => {
  const startDate = parseISO(calendar.startDate);
  const endDate = parseISO(calendar.endDate);

  if (date < startDate || date > endDate) {
    const firstCycleKey = Object.keys(calendar.cycles)[0] as Cycle;
    return {
      isSchoolYear: false,
      weekNumber: 0,
      cycle: firstCycleKey || 'Cycle 1' as Cycle,
      isTeachingDay: false
    };
  }

  // Determine current cycle
  const cycleEntry = Object.entries(calendar.cycles).find(([_, dates]) => {
    const cycleStart = parseISO(dates.startDate);
    const cycleEnd = parseISO(dates.endDate);
    return isWithinInterval(date, { start: cycleStart, end: cycleEnd });
  });

  const currentCycleName = cycleEntry ? cycleEntry[0] as Cycle : 'Cycle 1' as Cycle;

  // Calculate current week relative to the active cycle
  let weekNumber = 1;
  if (cycleEntry) {
    const cycleStart = parseISO(cycleEntry[1].startDate);
    weekNumber = differenceInWeeks(date, cycleStart) + 1;
  } else {
    // Fallback: calculate from start of year
    weekNumber = differenceInWeeks(date, startDate) + 1;
  }

  // Check if today is a teaching day (not weekend, not holiday)
  const isHoliday = calendar.holidays.some(h => isSameDay(parseISO(h.date), date));
  const isTeachingDay = !isWeekend(date) && !isHoliday;

  return {
    isSchoolYear: true,
    weekNumber,
    cycle: currentCycleName,
    isTeachingDay
  };
};

export const getNextLessonRecommendation = (
  grade: Grade,
  subject: string,
  curriculum: CurriculumEntry[],
  calendar: AcademicCalendar,
  pacingMaps: PacingMap[],
  lessonPlans: LessonPlan[],
  date: Date = new Date()
): NextLessonRecommendation | null => {
  const position = getTeachingPosition(calendar, date);
  const relevantPacingMap = pacingMaps.find(m => m.grade === grade && m.subject === subject && m.cycle === position.cycle);
  const relevantLessons = lessonPlans.filter(l => l.grade === grade && l.subject === subject);

  // Priority 1: Any unfinished lesson from the current active week
  const unfinishedCurrentWeek = relevantLessons.find(l => 
    l.weekNumber === position.weekNumber && 
    l.cycle === position.cycle && 
    l.status !== 'Completed' && 
    l.status !== 'Taught'
  );

  if (unfinishedCurrentWeek) {
    return {
      grade,
      subject,
      cycle: position.cycle,
      weekNumber: position.weekNumber,
      topic: unfinishedCurrentWeek.topic,
      subtopic: unfinishedCurrentWeek.subtopic,
      learningOutcomes: unfinishedCurrentWeek.learningOutcomes,
      lessonTitle: unfinishedCurrentWeek.topic,
      source: 'Current Week',
      status: 'Current'
    };
  }

  // Priority 2: Any missing lesson from an earlier week that should already be completed
  const overdueLesson = relevantLessons.find(l => 
    (l.weekNumber < position.weekNumber || (l.cycle !== position.cycle && l.cycle < position.cycle)) && 
    l.status !== 'Completed' && 
    l.status !== 'Taught'
  );

  if (overdueLesson) {
    return {
      grade,
      subject,
      cycle: overdueLesson.cycle,
      weekNumber: overdueLesson.weekNumber,
      topic: overdueLesson.topic,
      subtopic: overdueLesson.subtopic,
      learningOutcomes: overdueLesson.learningOutcomes,
      lessonTitle: overdueLesson.topic,
      source: 'Overdue',
      status: 'Overdue'
    };
  }

  // Priority 3: The next unplanned lesson from the current pacing week
  if (relevantPacingMap) {
    const currentPacingWeek = relevantPacingMap.weeks.find(w => w.weekNumber === position.weekNumber);
    if (currentPacingWeek) {
      // Check if we already have lessons for this week
      const lessonsThisWeek = relevantLessons.filter(l => l.weekNumber === position.weekNumber && l.cycle === position.cycle);
      
      // If we have fewer lessons than subtopics or outcomes, suggest the next chunk
      const curriculumEntry = curriculum.find(c => 
        c.grade === grade && 
        c.subject === subject && 
        c.topic === currentPacingWeek.topic
      );

      if (curriculumEntry) {
        return {
          grade,
          subject,
          cycle: position.cycle,
          weekNumber: position.weekNumber,
          topic: curriculumEntry.topic,
          subtopic: curriculumEntry.subtopic,
          learningOutcomes: curriculumEntry.learningOutcomes,
          lessonTitle: `${curriculumEntry.topic}: Part ${lessonsThisWeek.length + 1}`,
          source: 'Current Week',
          status: 'Current'
        };
      }
    }
  }

  // Priority 4: The next lesson from the next unfinished pacing week
  if (relevantPacingMap) {
    const nextUnfinishedWeek = relevantPacingMap.weeks
      .filter(w => w.weekNumber >= position.weekNumber)
      .find(w => {
        const lessonsForWeek = relevantLessons.filter(l => l.weekNumber === w.weekNumber && l.cycle === position.cycle);
        return lessonsForWeek.length === 0;
      });

    if (nextUnfinishedWeek) {
      const curriculumEntry = curriculum.find(c => 
        c.grade === grade && 
        c.subject === subject && 
        c.topic === nextUnfinishedWeek.topic
      );

      if (curriculumEntry) {
        return {
          grade,
          subject,
          cycle: position.cycle,
          weekNumber: nextUnfinishedWeek.weekNumber,
          topic: curriculumEntry.topic,
          subtopic: curriculumEntry.subtopic,
          learningOutcomes: curriculumEntry.learningOutcomes,
          lessonTitle: curriculumEntry.topic,
          source: 'Next Pacing Week',
          status: 'Upcoming'
        };
      }
    }
  }

  // Priority 5: If no pacing map exists, use curriculum sequence to suggest the next lesson
  const lastLesson = relevantLessons.sort((a, b) => (b.weekNumber - a.weekNumber))[0];
  const curriculumSequence = curriculum.filter(c => c.grade === grade && c.subject === subject);
  
  let nextCurriculumEntry;
  if (!lastLesson) {
    nextCurriculumEntry = curriculumSequence[0];
  } else {
    const currentIndex = curriculumSequence.findIndex(c => c.topic === lastLesson.topic);
    nextCurriculumEntry = curriculumSequence[currentIndex + 1] || curriculumSequence[0];
  }

  if (nextCurriculumEntry) {
    return {
      grade,
      subject,
      cycle: position.cycle,
      weekNumber: position.weekNumber,
      topic: nextCurriculumEntry.topic,
      subtopic: nextCurriculumEntry.subtopic,
      learningOutcomes: nextCurriculumEntry.learningOutcomes,
      lessonTitle: nextCurriculumEntry.topic,
      source: 'Curriculum Sequence',
      status: 'Current'
    };
  }

  return null;
};

export const getTeachingDaysForWeek = (calendar: AcademicCalendar, startDateStr: string, endDateStr: string) => {
  const startDate = parseISO(startDateStr);
  const endDate = parseISO(endDateStr);
  const days = [];
  
  let current = startDate;
  while (current <= endDate) {
    const isHoliday = calendar.holidays.some(h => isSameDay(parseISO(h.date), current));
    if (!isWeekend(current) && !isHoliday) {
      days.push({
        date: format(current, 'yyyy-MM-dd'),
        dayName: format(current, 'EEEE')
      });
    }
    current = addDays(current, 1);
  }
  
  return days;
};

export const suggestDailyBreakdown = (
  weekData: PacingWeek,
  teachingDays: { date: string, dayName: string }[]
) => {
  const { topic, learningOutcomes } = weekData;
  
  // Simple logic to split outcomes across days
  const breakdown = [];
  const outcomesPerDay = Math.ceil(learningOutcomes.length / teachingDays.length);

  for (let i = 0; i < teachingDays.length; i++) {
    const dayOutcomes = learningOutcomes.slice(i * outcomesPerDay, (i + 1) * outcomesPerDay);
    const { date, dayName } = teachingDays[i];
    
    breakdown.push({
      day: dayName,
      date,
      lessonTitle: dayOutcomes.length > 0 
        ? `${topic}: ${dayOutcomes[0].substring(0, 40)}...`
        : `${topic} - Continued`,
      outcomes: dayOutcomes
    });
  }

  return breakdown;
};

export const rescheduleLesson = (
  lesson: LessonPlan,
  calendar: AcademicCalendar,
  existingLessons: LessonPlan[]
): string => {
  let nextDate = addDays(parseISO(lesson.date), 1);
  
  while (true) {
    const dateStr = format(nextDate, 'yyyy-MM-dd');
    const isHoliday = calendar.holidays.some(h => h.date === dateStr);
    const isWknd = isWeekend(nextDate);
    const hasConflict = existingLessons.some(l => l.date === dateStr && l.subject === lesson.subject);
    
    if (!isHoliday && !isWknd && !hasConflict) {
      return dateStr;
    }
    
    nextDate = addDays(nextDate, 1);
    
    // Safety break
    if (nextDate > addDays(new Date(), 365)) break;
  }
  
  return format(nextDate, 'yyyy-MM-dd');
};

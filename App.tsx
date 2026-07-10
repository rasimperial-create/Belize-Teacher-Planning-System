import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import { CurriculumEntry, AcademicCalendar, PacingMap, UnitPlan, WeeklyPlan, LessonPlan, ResourcePack, CurriculumGuide, Grade } from './types';
import { DEFAULT_CALENDAR } from './constants';
import Dashboard from './components/Dashboard';
import ClassSelector from './components/ClassSelector';
import BloomObjectivesSpecialist from './components/BloomObjectivesSpecialist';
import UBLessonPlanModerator from './components/UBLessonPlanModerator';
import CurriculumManager from './components/CurriculumManager';
import CalendarSystem from './components/CalendarSystem';
import PacingEngine from './components/PacingEngine';
import YearMapDashboard from './components/YearMapDashboard';
import UnitPlanner from './components/UnitPlanner';
import WeeklyPlanner from './components/WeeklyPlanner';
import DailyLessonPlanner from './components/DailyLessonPlanner';
import ResourcePackGenerator from './components/ResourcePackGenerator';
import ProgressTracker from './components/ProgressTracker';
import AssessmentBuilder from './components/AssessmentBuilder';
import PrintCenter from './components/PrintCenter';
import Login from './components/Login';
import ErrorBoundary from './components/ErrorBoundary';
import { auth } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useFirestore } from './hooks/useFirestore';
import { Loader2 } from 'lucide-react';
import { where } from 'firebase/firestore';
import { UploadProvider } from './context/UploadContext';
import GlobalUploadProgress from './components/GlobalUploadProgress';

export default function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [selectedClass, setSelectedClass] = useState<Grade | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Firestore hooks
  const { data: curriculum, add: addCurriculum, update: updateCurriculum, remove: removeCurriculum, upsert: upsertCurriculum } = useFirestore<CurriculumEntry>('curriculum', [
    where('authorUid', '==', user?.uid),
    where('grade', '==', selectedClass || '')
  ]);
  const { data: calendars, add: addCalendar, update: updateCalendar, upsert: upsertCalendar } = useFirestore<AcademicCalendar>('calendars', [where('authorUid', '==', user?.uid)]);
  const { data: pacingMaps, add: addPacingMap, update: updatePacingMap, remove: removePacingMap } = useFirestore<PacingMap>('pacingMaps', [
    where('authorUid', '==', user?.uid),
    where('grade', '==', selectedClass || '')
  ]);
  const { data: unitPlans, add: addUnitPlan, update: updateUnitPlan, remove: removeUnitPlan } = useFirestore<UnitPlan>('unitPlans', [where('authorUid', '==', user?.uid)]);
  const { data: weeklyPlans, add: addWeeklyPlan, update: updateWeeklyPlan, remove: removeWeeklyPlan } = useFirestore<WeeklyPlan>('weeklyPlans', [
    where('authorUid', '==', user?.uid),
    where('grade', '==', selectedClass || '')
  ]);
  const { data: lessonPlans, add: addLessonPlan, update: updateLessonPlan, remove: removeLessonPlan } = useFirestore<LessonPlan>('lessonPlans', [
    where('authorUid', '==', user?.uid),
    where('grade', '==', selectedClass || '')
  ]);
  const { data: resourcePacks, add: addResourcePack, update: updateResourcePack, remove: removeResourcePack } = useFirestore<ResourcePack>('resourcePacks', [where('authorUid', '==', user?.uid)]);
  const { data: curriculumGuides, add: addCurriculumGuide, update: updateCurriculumGuide, remove: removeCurriculumGuide, upsert: upsertCurriculumGuide } = useFirestore<CurriculumGuide>('curriculumGuides', [
    where('authorUid', '==', user?.uid),
    where('grade', '==', selectedClass || '')
  ]);

  // Derived state
  const calendar = calendars.length > 0 ? calendars[0] : DEFAULT_CALENDAR;

  // Wrappers for set functions to maintain compatibility with existing components
  const setCurriculum = (newCurriculum: CurriculumEntry[]) => {
    // This is tricky because we're moving from bulk set to individual operations
    // For now, we'll just handle the most common use case: adding new entries
    // In a real app, we'd refactor the components to use the add/update/remove functions directly
  };

  const setCalendar = (newCalendar: AcademicCalendar) => {
    if (calendars.length > 0) {
      updateCalendar(calendars[0].id!, newCalendar);
    } else {
      addCalendar(newCalendar);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 size={48} className="animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!user) {
    return <Login onLoginSuccess={setUser} />;
  }

  if (selectedClass === null) {
    return (
      <ErrorBoundary>
        <ClassSelector onSelectClass={(className) => setSelectedClass(className)} />
      </ErrorBoundary>
    );
  }

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard 
          curriculum={curriculum} 
          calendar={calendar} 
          pacingMaps={pacingMaps} 
          lessonPlans={lessonPlans}
          setActiveView={setActiveView}
          selectedClass={selectedClass}
          curriculumGuides={curriculumGuides}
        />;
      case 'bloom-objectives':
        return <BloomObjectivesSpecialist 
          selectedClass={selectedClass}
        />;
      case 'ub-moderator':
        return <UBLessonPlanModerator 
          selectedClass={selectedClass}
        />;
      case 'year-map':
        return <YearMapDashboard 
          curriculum={curriculum} 
          calendar={calendar} 
          pacingMaps={pacingMaps} 
          lessonPlans={lessonPlans}
          setActiveView={setActiveView}
          selectedClass={selectedClass}
        />;
      case 'curriculum':
        return <CurriculumManager 
          curriculum={curriculum} 
          setCurriculum={(newItems) => {
            newItems.forEach(item => {
              upsertCurriculum(item.id, item);
            });
          }} 
          curriculumGuides={curriculumGuides}
          upsertCurriculumGuide={upsertCurriculumGuide}
          removeCurriculumGuide={removeCurriculumGuide}
          removeCurriculumEntry={removeCurriculum}
        />;
      case 'calendar':
        return <CalendarSystem 
          calendar={calendar} 
          setCalendar={setCalendar} 
        />;
      case 'pacing':
        return <PacingEngine 
          curriculum={curriculum} 
          calendar={calendar} 
          pacingMaps={pacingMaps} 
          addPacingMap={addPacingMap}
          updatePacingMap={updatePacingMap}
          removePacingMap={removePacingMap}
          selectedClass={selectedClass}
        />;
      case 'units':
        return <UnitPlanner 
          pacingMaps={pacingMaps} 
          unitPlans={unitPlans} 
          addUnitPlan={addUnitPlan}
          updateUnitPlan={updateUnitPlan}
          removeUnitPlan={removeUnitPlan}
          selectedClass={selectedClass}
        />;
      case 'weekly':
        return <WeeklyPlanner 
          calendar={calendar}
          pacingMaps={pacingMaps} 
          weeklyPlans={weeklyPlans} 
          addWeeklyPlan={addWeeklyPlan}
          updateWeeklyPlan={updateWeeklyPlan}
          addLessonPlan={addLessonPlan}
          addResourcePack={addResourcePack}
          setActiveView={setActiveView}
          setSelectedLessonId={setSelectedLessonId}
          selectedClass={selectedClass}
        />;
      case 'lessons':
        return <DailyLessonPlanner 
          curriculum={curriculum}
          calendar={calendar}
          pacingMaps={pacingMaps}
          weeklyPlans={weeklyPlans} 
          lessonPlans={lessonPlans} 
          addLessonPlan={addLessonPlan}
          updateLessonPlan={updateLessonPlan}
          setActiveView={setActiveView}
          initialLessonId={selectedLessonId}
          selectedClass={selectedClass}
        />;
      case 'resources':
        return <ResourcePackGenerator 
          lessonPlans={lessonPlans} 
          setLessonPlans={(newPlans) => {
            newPlans.forEach(plan => {
              if (plan.id) {
                updateLessonPlan(plan.id, plan);
              } else {
                addLessonPlan(plan);
              }
            });
          }}
          resourcePacks={resourcePacks} 
          setResourcePacks={(newPacks) => {
            newPacks.forEach(pack => {
              if (pack.id) {
                updateResourcePack(pack.id, pack);
              } else {
                addResourcePack(pack);
              }
            });
          }} 
        />;
      case 'analytics':
        return <ProgressTracker 
          curriculum={curriculum} 
          pacingMaps={pacingMaps} 
          lessonPlans={lessonPlans} 
        />;
      case 'assessments':
        return <AssessmentBuilder 
          curriculum={curriculum} 
          lessonPlans={lessonPlans} 
          selectedClass={selectedClass}
        />;
      case 'print':
        return <PrintCenter 
          curriculum={curriculum}
          calendar={calendar}
          pacingMaps={pacingMaps}
          unitPlans={unitPlans}
          weeklyPlans={weeklyPlans}
          lessonPlans={lessonPlans}
          resourcePacks={resourcePacks}
        />;
      default:
        return <Dashboard 
          curriculum={curriculum} 
          calendar={calendar} 
          pacingMaps={pacingMaps} 
          lessonPlans={lessonPlans}
          setActiveView={setActiveView}
          selectedClass={selectedClass}
          curriculumGuides={curriculumGuides}
        />;
    }
  };

  return (
    <ErrorBoundary>
      <UploadProvider>
        <Layout 
          activeView={activeView} 
          setActiveView={setActiveView}
          selectedClass={selectedClass}
          onSwitchClass={() => setSelectedClass(null)}
        >
          {renderView()}
        </Layout>
        <GlobalUploadProgress />
      </UploadProvider>
    </ErrorBoundary>
  );
}

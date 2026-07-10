import React from 'react';
import { 
  LayoutDashboard, 
  BookOpen, 
  Calendar, 
  Map, 
  FileText, 
  ListTodo, 
  GraduationCap, 
  LogOut,
  Search,
  Bell,
  Printer,
  BarChart3,
  Package,
  User as UserIcon,
  Target,
  FileCheck
} from 'lucide-react';
import { cn } from '../lib/utils';
import { auth, logOut } from '../firebase';
import { Grade } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeView: string;
  setActiveView: (view: string) => void;
  selectedClass: Grade | null;
  onSwitchClass: () => void;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'bloom-objectives', label: "Bloom's Objectives", icon: Target },
  { id: 'ub-moderator', label: "UB Plan Moderator", icon: FileCheck },
  { id: 'year-map', label: 'Year Map', icon: Map },
  { id: 'curriculum', label: 'Curriculum', icon: BookOpen },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'pacing', label: 'Pacing Engine', icon: Map },
  { id: 'units', label: 'Unit Plans', icon: FileText },
  { id: 'weekly', label: 'Weekly Planner', icon: ListTodo },
  { id: 'lessons', label: 'Lesson Plans', icon: GraduationCap },
  { id: 'resources', label: 'Resource Packs', icon: Package },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'print', label: 'Print Center', icon: Printer },
];

export default function Layout({ children, activeView, setActiveView, selectedClass, onSwitchClass }: LayoutProps) {
  const user = auth.currentUser;

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <GraduationCap size={24} />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 leading-tight">Belize Planning</h1>
            <p className="text-xs text-slate-500 font-medium">Teacher OS</p>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto py-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                activeView === item.id 
                  ? "bg-indigo-50 text-indigo-700 shadow-sm" 
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <item.icon size={18} className={cn(activeView === item.id ? "text-indigo-600" : "text-slate-400")} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <button 
            onClick={() => logOut()}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <div className="relative w-full">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search curriculum, plans, or resources..." 
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm transition-all"
              />
            </div>
          </div>

          {/* Active Class Indicator */}
          {selectedClass && (
            <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 px-4 py-2 rounded-xl">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">{selectedClass}</span>
              <button 
                onClick={onSwitchClass}
                className="text-[10px] uppercase font-bold bg-indigo-600 px-2 py-0.5 rounded text-white hover:bg-slate-900 transition-colors"
                id="switch-class-btn"
              >
                Switch Class
              </button>
            </div>
          )}

          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-full relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-px bg-slate-200 mx-2"></div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">{user?.displayName || 'Teacher'}</p>
                <p className="text-xs text-slate-500">Primary Educator</p>
              </div>
              {user?.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'User'} className="w-10 h-10 rounded-full border-2 border-white shadow-sm" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-indigo-100 border-2 border-white shadow-sm flex items-center justify-center text-indigo-700 font-bold">
                  <UserIcon size={20} />
                </div>
              )}
            </div>
          </div>
        </header>

        {/* View Content */}
        <div className="flex-1 overflow-y-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
}

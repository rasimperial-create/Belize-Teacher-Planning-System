import React, { useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Trash2, Clock, MapPin, Printer, X } from 'lucide-react';
import { AcademicCalendar, Cycle } from '../types';
import { CYCLES } from '../constants';
import { cn, formatDate } from '../lib/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isWeekend, addMonths, subMonths } from 'date-fns';

interface CalendarSystemProps {
  calendar: AcademicCalendar;
  setCalendar: (calendar: AcademicCalendar) => void;
}

export default function CalendarSystem({ calendar, setCalendar }: CalendarSystemProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date(calendar.startDate));
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [newEvent, setNewEvent] = useState({ date: format(new Date(), 'yyyy-MM-dd'), name: '', type: 'Holiday' as any });

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const getEventForDay = (date: Date) => {
    return calendar.holidays.find(h => isSameDay(new Date(h.date), date));
  };

  const addEvent = () => {
    if (!newEvent.name) return;
    setCalendar({
      ...calendar,
      holidays: [...calendar.holidays, newEvent]
    });
    setNewEvent({ date: format(new Date(), 'yyyy-MM-dd'), name: '', type: 'Holiday' });
    setShowAddEvent(false);
  };

  const deleteEvent = (date: string) => {
    setCalendar({
      ...calendar,
      holidays: calendar.holidays.filter(h => h.date !== date)
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Academic Calendar</h2>
          <p className="text-slate-500">Manage school cycles, holidays, and teaching days.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg font-medium hover:bg-slate-50 shadow-sm transition-all">
            <Printer size={18} />
            Print Calendar
          </button>
          <button 
            onClick={() => setShowAddEvent(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 shadow-sm transition-all"
          >
            <Plus size={18} />
            Add Event
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Calendar View */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">{format(currentMonth, 'MMMM yyyy')}</h3>
            <div className="flex gap-2">
              <button 
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="p-2 hover:bg-slate-100 rounded-lg text-slate-600"
              >
                <ChevronLeft size={20} />
              </button>
              <button 
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="p-2 hover:bg-slate-100 rounded-lg text-slate-600"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 border-b border-slate-100">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="py-3 text-center text-xs font-bold text-slate-400 uppercase tracking-wider">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {/* Empty cells for padding */}
            {Array.from({ length: startOfMonth(currentMonth).getDay() }).map((_, i) => (
              <div key={`empty-${i}`} className="h-24 border-b border-r border-slate-50 bg-slate-50/30"></div>
            ))}
            {days.map(day => {
              const event = getEventForDay(day);
              const isToday = isSameDay(day, new Date());
              const isWknd = isWeekend(day);
              
              return (
                <div 
                  key={day.toString()} 
                  className={cn(
                    "h-24 p-2 border-b border-r border-slate-100 relative group transition-colors",
                    isWknd ? "bg-slate-50/50" : "hover:bg-indigo-50/30"
                  )}
                >
                  <span className={cn(
                    "text-sm font-medium",
                    isToday ? "w-7 h-7 bg-indigo-600 text-white rounded-full flex items-center justify-center" : "text-slate-600",
                    isWknd && !isToday && "text-slate-400"
                  )}>
                    {format(day, 'd')}
                  </span>
                  
                  {event && (
                    <div className={cn(
                      "mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold truncate",
                      event.type === 'Holiday' ? "bg-red-100 text-red-700" :
                      event.type === 'PD Day' ? "bg-amber-100 text-amber-700" :
                      "bg-indigo-100 text-indigo-700"
                    )}>
                      {event.name}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          {/* Cycle Info */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock size={18} className="text-indigo-600" />
              Academic Cycles
            </h3>
            <div className="space-y-4">
              {CYCLES.map(cycle => (
                <div key={cycle} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-sm font-bold text-slate-900">{cycle}</p>
                  <p className="text-xs text-slate-500">
                    {formatDate(calendar.cycles[cycle].startDate)} - {formatDate(calendar.cycles[cycle].endDate)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <CalendarIcon size={18} className="text-indigo-600" />
              Upcoming Events
            </h3>
            <div className="space-y-3">
              {calendar.holidays
                .filter(h => new Date(h.date) >= new Date())
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                .slice(0, 5)
                .map((event, i) => (
                  <div key={i} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        event.type === 'Holiday' ? "bg-red-500" : "bg-indigo-500"
                      )}></div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{event.name}</p>
                        <p className="text-xs text-slate-500">{formatDate(event.date)}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => deleteEvent(event.date)}
                      className="p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Add Event Modal */}
      {showAddEvent && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">Add Calendar Event</h3>
              <button onClick={() => setShowAddEvent(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Name</label>
                <input 
                  type="text" 
                  value={newEvent.name}
                  onChange={(e) => setNewEvent({...newEvent, name: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border-slate-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  placeholder="e.g. Independence Day"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                  <input 
                    type="date" 
                    value={newEvent.date}
                    onChange={(e) => setNewEvent({...newEvent, date: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border-slate-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select 
                    value={newEvent.type}
                    onChange={(e) => setNewEvent({...newEvent, type: e.target.value as any})}
                    className="w-full px-4 py-2 bg-slate-50 border-slate-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  >
                    <option value="Holiday">Holiday</option>
                    <option value="PD Day">PD Day</option>
                    <option value="School Event">School Event</option>
                    <option value="No School">No School</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setShowAddEvent(false)} className="px-4 py-2 text-slate-600 font-medium">Cancel</button>
              <button 
                onClick={addEvent}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 shadow-sm transition-all"
              >
                Add Event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

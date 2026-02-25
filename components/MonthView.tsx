
import React, { useState } from 'react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { Task, TaskStatus } from '../types';
import EditTaskDialog from './EditTaskDialog';

interface MonthViewProps {
  tasks: Task[];
  focusedDate: Date;
  onDateClick: (date: Date) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onMoveTask: (taskId: string, newDate: string) => void;
  onUpdateTask: (taskId: string, updates: { title?: string; date?: string }) => void;
}

const MonthView: React.FC<MonthViewProps> = ({ tasks, focusedDate, onDateClick, onToggleTask, onDeleteTask, onMoveTask, onUpdateTask }) => {
  const monthStart = startOfMonth(focusedDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const days = eachDayOfInterval({ start: startDate, end: endDate });
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTargetDate, setDropTargetDate] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const getDayTasks = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return tasks.filter(t => t.date === dateStr);
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('taskId', taskId);
  };

  const handleDragOver = (e: React.DragEvent, dateStr: string) => {
    e.preventDefault();
    setDropTargetDate(dateStr);
  };

  const handleDrop = (e: React.DragEvent, dateStr: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId') || draggedTaskId;
    if (taskId) onMoveTask(taskId, dateStr);
    setDraggedTaskId(null);
    setDropTargetDate(null);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-950 select-none">
      <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900">
        <h2 className="text-[15px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
          {format(focusedDate, 'MMMM yyyy')}
        </h2>
        <div className="flex gap-2">
          <button onClick={() => onDateClick(subMonths(focusedDate, 1))} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md text-slate-500 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button onClick={() => onDateClick(new Date())} className="text-[12px] px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md text-slate-500 font-medium">
            Today
          </button>
          <button onClick={() => onDateClick(addMonths(focusedDate, 1))} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md text-slate-500 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
          <div key={d} className="py-2 text-center text-[11px] text-slate-400 font-bold uppercase tracking-tighter">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 flex-grow overflow-auto">
        {days.map((day, i) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const dayTasks = getDayTasks(day);
          const isSelected = isSameDay(day, focusedDate);
          const currentMonth = isSameMonth(day, monthStart);
          const isToday = isSameDay(day, new Date());
          const isDropTarget = dropTargetDate === dateStr;
          
          return (
            <div
              key={i}
              onClick={() => onDateClick(day)}
              onDragOver={(e) => handleDragOver(e, dateStr)}
              onDragLeave={() => setDropTargetDate(null)}
              onDrop={(e) => handleDrop(e, dateStr)}
              className={`
                min-h-[120px] p-1.5 border-b border-r border-slate-50 dark:border-slate-800 cursor-pointer transition-all flex flex-col
                ${!currentMonth ? 'bg-slate-50/30 dark:bg-slate-900/20 text-slate-300 dark:text-slate-700' : 'text-slate-700 dark:text-slate-300 hover:bg-blue-50/10 dark:hover:bg-blue-900/10'}
                ${isSelected ? 'bg-blue-50/30 dark:bg-blue-900/20 !border-blue-100 dark:!border-blue-800 ring-1 ring-inset ring-blue-100/50 dark:ring-blue-800/50 z-10' : ''}
                ${isDropTarget ? 'bg-blue-100/50 dark:bg-blue-800/50 ring-2 ring-inset ring-blue-400 scale-[1.02] z-20 shadow-lg' : ''}
              `}
            >
              <div className="flex justify-between items-start mb-1.5">
                <div className={`text-[12px] font-semibold inline-flex items-center justify-center w-6 h-6 rounded-full ${isToday ? 'bg-blue-600 text-white' : ''}`}>
                  {format(day, 'd')}
                </div>
              </div>
              
              <div className="flex flex-col gap-1 overflow-hidden">
                {dayTasks.map(task => (
                  <div 
                    key={task.id} 
                    draggable
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    onClick={(e) => { e.stopPropagation(); onToggleTask(task.id); }}
                    className={`
                      group relative flex items-center gap-1.5 px-1.5 py-1 rounded text-[11px] cursor-grab active:cursor-grabbing leading-tight transition-all
                      ${task.status === TaskStatus.Done ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400/70' : 'bg-blue-50/50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-100 dark:hover:bg-slate-700'}
                      ${draggedTaskId === task.id ? 'opacity-30 scale-95' : 'opacity-100'}
                    `}
                  >
                    <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 border ${task.status === TaskStatus.Done ? 'bg-emerald-400 border-emerald-400' : 'border-slate-300 dark:border-slate-600'}`}>
                      {task.status === TaskStatus.Done && (
                        <svg className="w-full h-full text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <span className={`truncate flex-grow ${task.status === TaskStatus.Done ? 'line-through opacity-60' : ''}`}>
                      {task.title}
                    </span>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          setEditingTask(task); 
                        }} 
                        className="p-0.5 text-slate-300 dark:text-slate-600 hover:text-blue-500 dark:hover:text-blue-400 transition-colors"
                        title="编辑任务"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          onDeleteTask(task.id); 
                        }} 
                        className="p-0.5 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
                        title="删除任务"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <EditTaskDialog
        task={editingTask}
        isOpen={editingTask !== null}
        onClose={() => setEditingTask(null)}
        onSave={(taskId, updates) => {
          onUpdateTask(taskId, updates);
          setEditingTask(null);
        }}
      />
    </div>
  );
};

export default MonthView;

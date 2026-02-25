
import React, { useState } from 'react';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay } from 'date-fns';
import { Task, TaskStatus } from '../types';
import EditTaskDialog from './EditTaskDialog';

interface WeekViewProps {
  tasks: Task[];
  focusedDate: Date;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onMoveTask: (taskId: string, newDate: string) => void;
  onUpdateTask: (taskId: string, updates: { title?: string; date?: string }) => void;
}

const WeekView: React.FC<WeekViewProps> = ({ tasks, focusedDate, onToggleTask, onDeleteTask, onMoveTask, onUpdateTask }) => {
  const weekStart = startOfWeek(focusedDate);
  const weekEnd = endOfWeek(focusedDate);
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTargetDate, setDropTargetDate] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const getTasksForDay = (date: Date) => {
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
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <h2 className="text-[15px] font-bold text-slate-800 dark:text-slate-200 tracking-tight">Weekly Board: {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}</h2>
        <p className="text-[11px] text-slate-400 dark:text-slate-500">Manage your weekly progress. Drag cards to reschedule.</p>
      </div>

      <div className="flex-grow flex overflow-x-auto p-4 gap-4 items-start pb-24">
        {weekDays.map(day => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const dayTasks = getTasksForDay(day);
          const isToday = isSameDay(day, new Date());
          const isFocused = isSameDay(day, focusedDate);
          const isDropTarget = dropTargetDate === dateStr;

          return (
            <section 
              key={day.toString()} 
              onDragOver={(e) => handleDragOver(e, dateStr)}
              onDragLeave={() => setDropTargetDate(null)}
              onDrop={(e) => handleDrop(e, dateStr)}
              className={`flex-shrink-0 w-72 h-full flex flex-col rounded-xl overflow-hidden transition-all duration-300 border-2 ${
                isDropTarget ? 'border-blue-400 bg-blue-50/30 dark:bg-blue-900/20 scale-[1.01] shadow-xl z-20' : 'border-transparent'
              } ${isFocused ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
            >
              <div className={`p-3 border-b dark:border-slate-800 ${
                isToday ? 'bg-blue-600 text-white shadow-lg' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[14px] font-bold block leading-tight">{format(day, 'EEEE')}</span>
                    <span className={`text-[11px] font-medium ${isToday ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'}`}>
                      {format(day, 'MMM d')}
                    </span>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isToday ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}>
                    {dayTasks.length}
                  </span>
                </div>
              </div>

              <div className={`flex-grow overflow-y-auto p-2 space-y-2 transition-colors ${isDropTarget ? 'bg-blue-100/40 dark:bg-blue-900/40' : 'bg-slate-200/50 dark:bg-slate-900/50'}`}>
                {dayTasks.length === 0 ? (
                  <div className="text-center py-8 text-[12px] text-slate-400/70 dark:text-slate-600 italic border-2 border-dashed border-slate-300 dark:border-slate-800 rounded-lg">
                    No tasks
                  </div>
                ) : (
                  dayTasks.map(task => (
                    <div 
                      key={task.id} 
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      className={`group relative flex flex-col gap-2 p-3 rounded-lg bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700 hover:shadow-md dark:hover:border-slate-600 cursor-grab active:cursor-grabbing transition-all ${
                        task.status === TaskStatus.Done ? 'opacity-75 dark:opacity-60' : ''
                      } ${draggedTaskId === task.id ? 'opacity-20 scale-90 rotate-1' : 'opacity-100'}`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={task.status === TaskStatus.Done}
                          onChange={() => onToggleTask(task.id)}
                          className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 cursor-pointer bg-transparent"
                        />
                        <span 
                          className={`text-[13px] font-medium leading-relaxed flex-grow cursor-pointer ${
                            task.status === TaskStatus.Done ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-slate-700 dark:text-slate-200'
                          }`}
                          onClick={() => onToggleTask(task.id)}
                        >
                          {task.title}
                        </span>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingTask(task);
                            }} 
                            className="p-1 text-slate-300 dark:text-slate-600 hover:text-blue-500 dark:hover:text-blue-400 transition-colors"
                            title="编辑任务"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteTask(task.id);
                            }} 
                            className="p-1 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
                            title="删除任务"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between items-center mt-1">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                          task.status === TaskStatus.Done ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400'
                        }`}>
                          {task.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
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

export default WeekView;

import React, { useState } from 'react';
import { format, isSameDay, addDays, subDays } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Task, TaskStatus } from '../types';
import EditTaskDialog from './EditTaskDialog';
import { METABASE_DASHBOARD_URL } from '../constants';

import QuickAdd from './QuickAdd';

interface DayViewProps {
  tasks: Task[];
  focusedDate: Date;
  onDateChange?: (date: Date) => void;
  onAddTask: (text: string) => void;
  isAddLoading: boolean;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onMoveTask: (taskId: string, newDate: string) => void;
  onUpdateTask: (taskId: string, updates: { title?: string; date?: string }) => void;
}

/**
 * 日看板：左侧今日任务列表（约 1/3 宽），右侧看见大盘（约 2/3 宽）
 */
const DayView: React.FC<DayViewProps> = ({
  tasks,
  focusedDate,
  onDateChange,
  onAddTask,
  isAddLoading,
  onToggleTask,
  onDeleteTask,
  onMoveTask,
  onUpdateTask,
}) => {
  const dateStr = format(focusedDate, 'yyyy-MM-dd');
  const dayTasks = tasks.filter((t) => t.date === dateStr);
  const isToday = isSameDay(focusedDate, new Date());
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const goPrev = () => onDateChange?.(subDays(focusedDate, 1));
  const goNext = () => onDateChange?.(addDays(focusedDate, 1));
  const goToday = () => onDateChange?.(new Date());

  return (
    <div className="flex h-full w-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* 左侧：任务列表，占 1/3 */}
      <aside className="w-1/3 min-w-0 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h2 className="text-[15px] font-bold text-slate-800 dark:text-slate-200 tracking-tight mb-1">
            日看板
          </h2>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-3">
            专注当日任务，右侧可随时查看数据大盘
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="上一天"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={goNext}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="下一天"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <span
              className={`flex-1 text-[13px] font-semibold px-2 ${
                isToday ? 'text-blue-600 dark:text-blue-400' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {format(focusedDate, 'M月d日 EEEE', { locale: zhCN })}
              {isToday && (
                <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400">
                  今天
                </span>
              )}
            </span>
            {!isToday && (
              <button
                type="button"
                onClick={goToday}
                className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                回到今天
              </button>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2 min-h-0">
          {dayTasks.length === 0 ? (
            <div className="text-center py-10 text-[13px] text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              当日暂无任务
            </div>
          ) : (
            dayTasks.map((task) => (
              <div
                key={task.id}
                className={`group relative flex flex-col gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transition-all ${
                  task.status === TaskStatus.Done ? 'opacity-75 dark:opacity-60' : ''
                }`}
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
                      task.status === TaskStatus.Done
                        ? 'text-slate-400 dark:text-slate-500 line-through'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                    onClick={() => onToggleTask(task.id)}
                  >
                    {task.title}
                  </span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTask(task);
                      }}
                      className="p-1 text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors"
                      title="编辑任务"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteTask(task.id);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
                      title="删除任务"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center mt-0.5">
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                      task.status === TaskStatus.Done
                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400'
                        : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {task.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 快速添加：对齐左侧栏底部 */}
        <QuickAdd onAdd={onAddTask} isLoading={isAddLoading} inline />
      </aside>

      {/* 右侧：看见大盘，占 2/3 */}
      <section className="flex-1 min-w-0 flex flex-col bg-slate-100 dark:bg-slate-900">
        <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <h3 className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">看见大盘</h3>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">数据一览</span>
        </div>
        <div className="flex-1 min-h-0 p-4">
          <iframe
            src={METABASE_DASHBOARD_URL}
            frameBorder="0"
            width="100%"
            height="100%"
            allowTransparency
            className="rounded-lg bg-white dark:bg-slate-800 shadow-sm"
            title="看见大盘"
          />
        </div>
      </section>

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

export default DayView;

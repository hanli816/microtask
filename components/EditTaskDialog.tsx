import React, { useState, useEffect } from 'react';
import { Task } from '../types';
import { parseTaskPrompt } from '../services/geminiService';

interface EditTaskDialogProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskId: string, updates: { title: string; date: string }) => void;
}

const EditTaskDialog: React.FC<EditTaskDialogProps> = ({ task, isOpen, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDate(task.date);
    }
  }, [task]);

  if (!isOpen || !task) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onSave(task.id, { title: title.trim(), date });
      onClose();
    }
  };

  const handleQuickDate = (text: string) => {
    const result = parseTaskPrompt(text);
    if (result.date) {
      setDate(result.date);
    }
    // 快速日期设置只更新日期，不修改标题
  };

  return (
    <div 
      className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-[18px] font-bold text-slate-800 dark:text-slate-200">编辑任务</h2>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">修改任务标题和日期</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
              任务标题
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="输入任务标题"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[14px] focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
              日期
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[14px] focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
              快速日期设置
            </label>
            <div className="flex flex-wrap gap-2">
              {['今天', '明天', '后天', '下周一'].map((quickDate) => (
                <button
                  key={quickDate}
                  type="button"
                  onClick={() => handleQuickDate(quickDate)}
                  className="px-3 py-1.5 text-[12px] font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-100 dark:hover:bg-blue-900/30 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {quickDate}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg text-[14px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className={`flex-1 px-4 py-2.5 rounded-lg text-[14px] font-semibold transition-all ${
                title.trim()
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg active:scale-95'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-600 cursor-not-allowed'
              }`}
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTaskDialog;

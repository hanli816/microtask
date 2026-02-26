
import React, { useState } from 'react';

interface QuickAddProps {
  onAdd: (text: string) => void;
  isLoading: boolean;
  /** 内联模式：不固定定位，用于日看板左侧栏底部 */
  inline?: boolean;
}

const QuickAdd: React.FC<QuickAddProps> = ({ onAdd, isLoading, inline }) => {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onAdd(input.trim());
      setInput('');
    }
  };

  const formClass = inline
    ? 'relative flex items-center w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5 transition-all focus-within:ring-2 focus-within:ring-blue-400/20 dark:focus-within:ring-blue-900/30'
    : 'relative flex items-center bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl p-1.5 group transition-all focus-within:ring-4 focus-within:ring-blue-400/20 dark:focus-within:ring-blue-900/30';

  return (
    <div className={inline ? 'w-full shrink-0 p-4 pt-3 border-t border-slate-200 dark:border-slate-800' : 'fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-2xl px-6 z-50'}>
      <form 
        onSubmit={handleSubmit}
        className={formClass}
      >
        <div className="flex-grow flex items-center pl-4">
          <svg className={`w-5 h-5 mr-3 ${isLoading ? 'animate-spin text-blue-500' : 'text-slate-400 dark:text-slate-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {isLoading ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            )}
          </svg>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            placeholder="快速添加任务（支持：今天、明天、后天、下周一等）"
            className="w-full bg-transparent border-none focus:ring-0 text-[14px] font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-300 dark:placeholder:text-slate-600 py-2.5"
          />
        </div>
        <button 
          type="submit"
          disabled={!input.trim() || isLoading}
          className={`px-6 py-2.5 rounded-xl text-[12px] font-bold transition-all ${input.trim() && !isLoading ? 'bg-blue-600 text-white shadow-lg active:scale-95' : 'bg-slate-100 dark:bg-slate-800 text-slate-300 dark:text-slate-700 cursor-not-allowed'}`}
        >
          Add Task
        </button>
      </form>
    </div>
  );
};

export default QuickAdd;

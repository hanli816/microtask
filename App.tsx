import React, { useState, useEffect, useCallback, useRef } from 'react';
import { format } from 'date-fns';
import { Task, TaskStatus } from './types';
import MonthView from './components/MonthView';
import WeekView from './components/WeekView';
import DayView from './components/DayView';
import QuickAdd from './components/QuickAdd';
import DashboardModal from './components/DashboardModal';
import BookmarksModal from './components/BookmarksModal';
import { parseTaskPrompt } from './services/geminiService';
import LoginScreen from './components/LoginScreen';
import {
  isCloudEnabled,
  getCurrentUserCode,
  getOrCreateUserId,
  getLocalTasksKey,
  fetchTasksFromCloud,
  saveTasksToCloud,
  insertTaskToCloud,
  updateTaskInCloud,
  deleteTaskFromCloud,
  subscribeTasksRealtime,
  bindSyncCode,
  logout,
  loginWithCode,
} from './services/supabase';

type ViewMode = 'month' | 'week' | 'day';

const App: React.FC = () => {
  const userCode = getCurrentUserCode();

  // 未登录时显示登录界面
  if (!userCode) {
    return <LoginWrapper onLogin={loginWithCode} />;
  }

  return <AppContent userCode={userCode} />;
};

/** 包装登录页以获取 theme 并渲染登录界面 */
function LoginWrapper({ onLogin }: { onLogin: (code: string) => void }) {
  const [isDarkMode] = useState(() => {
    const saved = localStorage.getItem('micro_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <LoginScreen onLogin={onLogin} isDarkMode={isDarkMode} />
    </div>
  );
}

const AppContent: React.FC<{ userCode: string }> = ({ userCode }) => {
  const localTasksKey = getLocalTasksKey(userCode);

  // 云端直连：以云端为唯一数据源，初始为空，由 useEffect 拉取；未配置云端时从 localStorage 读（按专属码隔离）
  const [tasks, setTasks] = useState<Task[]>(() => {
    if (isCloudEnabled) return [];
    try {
      const saved = localStorage.getItem(localTasksKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
      // 迁移：旧版单用户数据 micro_tasks 复制到当前专属码下
      const legacy = localStorage.getItem('micro_tasks');
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed)) {
          localStorage.setItem(localTasksKey, legacy);
          localStorage.removeItem('micro_tasks');
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load tasks from localStorage', e);
    }
    return [];
  });
  const [tasksLoading, setTasksLoading] = useState<boolean>(isCloudEnabled);
  const [focusedDate, setFocusedDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const savedTheme = localStorage.getItem('micro_theme');
    if (savedTheme === 'dark') return true;
    if (savedTheme === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [isDashboardOpen, setIsDashboardOpen] = useState<boolean>(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState<boolean>(false);
  const [syncPanelOpen, setSyncPanelOpen] = useState<boolean>(false);
  const [bindCodeInput, setBindCodeInput] = useState<string>('');
  const [cloudError, setCloudError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const syncPanelRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);

  // 云端直连：首次加载从云端拉取，并订阅 Realtime（有变更就重新拉取）
  useEffect(() => {
    if (!isCloudEnabled) return;
    const userId = getOrCreateUserId();
    let cancelled = false;
    (async () => {
      const result = await fetchTasksFromCloud(userId);
      if (cancelled) return;
      if (result.ok) setTasks(result.tasks);
      else {
        setTasks([]);
        const msg = result.error.includes('Failed to fetch')
          ? '列表加载失败: 无法连接 Supabase。请检查网络、项目是否暂停、.env 配置并重启 dev'
          : '列表加载失败: ' + result.error;
        setCloudError(msg);
        setTimeout(() => setCloudError(''), 12000);
      }
      setTasksLoading(false);
    })();
    const unsub = subscribeTasksRealtime(userId, (next) => {
      if (cancelled) return;
      setTasks(next);
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  // 点击同步面板外关闭
  useEffect(() => {
    if (!syncPanelOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (syncPanelRef.current && !syncPanelRef.current.contains(e.target as Node)) {
        setSyncPanelOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [syncPanelOpen]);

  // 仅本地模式：任务变更时写 localStorage；云端直连时增删改已直接调接口，不写本地
  useEffect(() => {
    if (isCloudEnabled) return;
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setSaveStatus('saving');
    localStorage.setItem(localTasksKey, JSON.stringify(tasks));
    const t = setTimeout(() => setSaveStatus('saved'), 400);
    return () => clearTimeout(t);
  }, [tasks, isCloudEnabled, localTasksKey]);

  // 同步主题到 HTML 标签
  useEffect(() => {
    localStorage.setItem('micro_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const addTask = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const result = parseTaskPrompt(trimmed);
    const title = (result.title || trimmed) || '未命名任务';
    const newTask: Task = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      date: result.date || format(new Date(), 'yyyy-MM-dd'),
      status: TaskStatus.Todo,
      createdAt: Date.now()
    };
    if (result.date) setFocusedDate(new Date(result.date));

    if (isCloudEnabled) {
      setSaveStatus('saving');
      setCloudError('');
      const res = await insertTaskToCloud(getOrCreateUserId(), newTask);
      setSaveStatus('saved');
      if (res.ok) {
        setTasks(prev => [...prev, res.task]);
      } else {
        const msg = res.error.includes('Failed to fetch')
          ? '添加失败: 无法连接 Supabase。请检查：① 网络是否正常 ② Supabase 项目是否已暂停（控制台恢复）③ .env 中 VITE_SUPABASE_URL 是否正确并已重启 dev'
          : '添加失败: ' + res.error;
        setCloudError(msg);
        setTimeout(() => setCloudError(''), 12000);
      }
    } else {
      setTasks(prev => [...prev, newTask]);
    }
  }, []);

  const toggleTask = useCallback(async (id: string) => {
    const nextStatus = (t: Task) => t.status === TaskStatus.Todo ? TaskStatus.Done : TaskStatus.Todo;
    if (isCloudEnabled) {
      const t = tasks.find(x => x.id === id);
      if (!t) return;
      setSaveStatus('saving');
      const ok = await updateTaskInCloud(getOrCreateUserId(), id, { status: nextStatus(t) });
      setSaveStatus('saved');
      if (ok) setTasks(prev => prev.map(x => x.id === id ? { ...x, status: nextStatus(x) } : x));
    } else {
      setTasks(prev => prev.map(t => t.id === id ? { ...t, status: nextStatus(t) } : t));
    }
  }, [tasks]);

  const deleteTask = useCallback(async (id: string) => {
    if (isCloudEnabled) {
      setSaveStatus('saving');
      const ok = await deleteTaskFromCloud(getOrCreateUserId(), id);
      setSaveStatus('saved');
      if (ok) setTasks(prev => prev.filter(t => t.id !== id));
    } else {
      setTasks(prev => prev.filter(t => t.id !== id));
    }
  }, []);

  const moveTask = useCallback(async (taskId: string, newDate: string) => {
    if (isCloudEnabled) {
      setSaveStatus('saving');
      const ok = await updateTaskInCloud(getOrCreateUserId(), taskId, { date: newDate });
      setSaveStatus('saved');
      if (ok) setTasks(prev => prev.map(t => t.id === taskId ? { ...t, date: newDate } : t));
    } else {
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, date: newDate } : t));
    }
  }, []);

  const updateTask = useCallback(async (taskId: string, updates: { title?: string; date?: string }) => {
    if (isCloudEnabled) {
      setSaveStatus('saving');
      const ok = await updateTaskInCloud(getOrCreateUserId(), taskId, updates);
      setSaveStatus('saved');
      if (ok) setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updates } : t));
    } else {
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updates } : t));
    }
  }, []);

  const handleDateFocus = (date: Date) => {
    setFocusedDate(date);
  };

  const exportTasks = () => {
    const dataStr = JSON.stringify(tasks, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `tasks_backup_${format(new Date(), 'yyyyMMdd_HHmm')}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importedTasks = JSON.parse(event.target?.result as string);
        if (!Array.isArray(importedTasks)) return;
        if (!confirm('是否要导入这些任务？')) return;
        const merged = [...tasks, ...importedTasks];
        if (isCloudEnabled) {
          setSaveStatus('saving');
          const ok = await saveTasksToCloud(getOrCreateUserId(), merged);
          setSaveStatus('saved');
          if (ok) setTasks(merged);
        } else {
          setTasks(merged);
        }
      } catch (err) {
        alert('解析文件失败');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className={`flex flex-col h-screen w-screen overflow-hidden relative transition-colors duration-300 ${isDarkMode ? 'bg-slate-950 text-slate-200' : 'bg-slate-100 text-slate-800'}`}>
      <header className="flex items-center justify-between px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 z-50 transition-colors duration-300">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-pulse"></div>
            <h1 className="text-[14px] font-bold text-slate-800 dark:text-slate-100 hidden lg:block">MicroTask Master</h1>
          </div>
          
          <div className="flex items-center gap-2">
            {cloudError && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                {cloudError}
              </span>
            )}
            <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium transition-all duration-500 ${
              saveStatus === 'saved' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' : 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'
            }`}>
              <svg className={`w-3 h-3 ${saveStatus === 'saving' ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
              <span className="hidden sm:inline">{saveStatus === 'saved' ? '已安全保存' : '正在同步...'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative" ref={syncPanelRef}>
            <button
              onClick={() => setSyncPanelOpen((v) => !v)}
              className="px-3 py-1.5 text-[12px] font-semibold rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-all"
            >
              同步
            </button>
            {syncPanelOpen && (
              <div className="absolute left-0 top-full mt-1 w-80 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg z-50 text-left">
                {!isCloudEnabled ? (
                  <>
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 mb-3">
                      未检测到云端配置。请在项目根目录配置 .env 中的 VITE_SUPABASE_URL 和 VITE_SUPABASE_ANON_KEY，然后<strong>重启开发服务器</strong>（重新运行 npm run dev）。
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">当前专属码：<code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">{userCode}</code></p>
                  </>
                ) : (
                  <>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">当前专属码（在其它设备输入此码即可同步任务）</p>
                    <div className="flex items-center gap-2 mb-3">
                      <code className="flex-1 text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded truncate">
                        {userCode}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(userCode);
                          setSyncPanelOpen(false);
                        }}
                        className="text-[11px] font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap"
                      >
                        复制
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">切换账号：输入其它专属码并点击「切换」</p>
                    <div className="flex gap-2 mb-3">
                      <input
                        type="text"
                        value={bindCodeInput}
                        onChange={(e) => setBindCodeInput(e.target.value)}
                        placeholder="输入专属码"
                        className="flex-1 text-[12px] px-2 py-1.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => bindSyncCode(bindCodeInput)}
                        className="text-[11px] font-medium px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700"
                      >
                        切换
                      </button>
                    </div>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => { logout(); setSyncPanelOpen(false); }}
                  className="w-full text-[11px] font-medium py-2 rounded border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  退出登录
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => setIsBookmarksOpen(true)}
            className="px-4 py-1.5 text-[12px] font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition-all active:scale-95"
          >
            我的收藏
          </button>
          <button
            onClick={() => setIsDashboardOpen(true)}
            className="px-4 py-1.5 text-[12px] font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition-all active:scale-95"
          >
            看见大盘
          </button>
          
          <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button 
              onClick={() => {
                setViewMode('day');
                setFocusedDate(new Date());
              }}
              className={`px-4 py-1 text-[12px] font-semibold rounded-md transition-all ${viewMode === 'day' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}
            >
              日看板
            </button>
            <button 
              onClick={() => setViewMode('month')}
              className={`px-4 py-1 text-[12px] font-semibold rounded-md transition-all ${viewMode === 'month' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}
            >
              月视图
            </button>
            <button 
              onClick={() => setViewMode('week')}
              className={`px-4 py-1 text-[12px] font-semibold rounded-md transition-all ${viewMode === 'week' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}
            >
              周看板
            </button>
          </div>

          <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-4">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title={isDarkMode ? "切换至浅色模式" : "切换至深色模式"}
            >
              {isDarkMode ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M16.243 16.243l.707.707M7.757 7.757l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" /></svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
              )}
            </button>
            <button 
              onClick={exportTasks}
              className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title="导出备份"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            </button>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title="从备份恢复"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            </button>
            <input type="file" ref={fileInputRef} onChange={handleImport} accept=".json" className="hidden" />
          </div>
        </div>

        <div className="text-[11px] text-slate-400 font-bold bg-slate-50 dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-100 dark:border-slate-700 hidden sm:block transition-colors">
          <span className="text-blue-600 dark:text-blue-400">{tasks.filter(t => t.status === TaskStatus.Done).length}</span>
          <span className="mx-1">/</span>
          <span>{tasks.length} 已完成</span>
        </div>
      </header>

      <main className="flex-grow overflow-hidden relative">
        {tasksLoading ? (
          <div className="h-full w-full flex items-center justify-center text-slate-500 dark:text-slate-400 text-[14px]">
            加载中…
          </div>
        ) : (
          <>
            {tasks.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <p className="text-center text-slate-500 dark:text-slate-400 text-[14px] px-4 max-w-md">
                  还没有任务，在<strong className="text-slate-700 dark:text-slate-300">页面底部输入框</strong>添加即可（支持：今天开会、明天提交报告、下周一例会 等）
                </p>
              </div>
            )}
            {viewMode === 'day' ? (
              <div className="h-full w-full animate-in fade-in duration-300">
                <DayView
                  tasks={tasks}
                  focusedDate={focusedDate}
                  onDateChange={setFocusedDate}
                  onAddTask={addTask}
                  isAddLoading={isCloudEnabled && saveStatus === 'saving'}
                  onToggleTask={toggleTask}
                  onDeleteTask={deleteTask}
                  onMoveTask={moveTask}
                  onUpdateTask={updateTask}
                />
              </div>
            ) : viewMode === 'month' ? (
              <div className="h-full w-full animate-in fade-in duration-300">
                <MonthView tasks={tasks} focusedDate={focusedDate} onDateClick={handleDateFocus} onToggleTask={toggleTask} onDeleteTask={deleteTask} onMoveTask={moveTask} onUpdateTask={updateTask} />
              </div>
            ) : (
              <div className="h-full w-full animate-in slide-in-from-right-2 fade-in duration-300">
                <WeekView tasks={tasks} focusedDate={focusedDate} onToggleTask={toggleTask} onDeleteTask={deleteTask} onMoveTask={moveTask} onUpdateTask={updateTask} />
              </div>
            )}
          </>
        )}
      </main>

      {viewMode !== 'day' && <QuickAdd onAdd={addTask} isLoading={isCloudEnabled && saveStatus === 'saving'} />}
      
      {/* 我的收藏弹窗 */}
      <BookmarksModal isOpen={isBookmarksOpen} onClose={() => setIsBookmarksOpen(false)} userCode={userCode} />
      
      {/* 看见大盘弹窗 */}
      <DashboardModal isOpen={isDashboardOpen} onClose={() => setIsDashboardOpen(false)} />
    </div>
  );
};

export default App;

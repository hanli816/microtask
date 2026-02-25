/**
 * 登录页：通过专属码进入任务空间
 * 未登录时 App 会渲染此组件；输入专属码点击「进入」后调用 onLogin
 */
import React, { useState } from 'react';

export interface LoginScreenProps {
  onLogin: (code: string) => void;
  isDarkMode: boolean;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, isDarkMode }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError('请输入专属码');
      return;
    }
    if (trimmed.length < 4 || trimmed.length > 24) {
      setError('专属码为 4～24 个字符');
      return;
    }
    setError('');
    onLogin(trimmed);
  };

  return (
    <div
      className={
        'min-h-screen flex flex-col items-center justify-center px-4 transition-colors duration-300 ' +
        (isDarkMode
          ? 'bg-slate-900 text-slate-100'
          : 'bg-slate-50 text-slate-800')
      }
    >
      <div
        className={
          'w-full max-w-sm rounded-2xl p-8 shadow-xl ' +
          (isDarkMode ? 'bg-slate-800' : 'bg-white')
        }
      >
        <h1 className="text-2xl font-semibold text-center mb-2">
          MicroTask Master
        </h1>
        <p className="text-sm text-center mb-6 text-slate-500 dark:text-slate-400">
          输入专属码进入你的任务空间
        </p>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError('');
            }}
            placeholder="4～24 个字符，如 mypin123"
            className={
              'w-full px-4 py-3 rounded-lg border text-base placeholder-slate-400 ' +
              (isDarkMode
                ? 'bg-slate-700 border-slate-600 text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
                : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500')
            }
            autoFocus
          />
          {error && (
            <p className="mt-2 text-sm text-red-500 dark:text-red-400">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="mt-4 w-full py-3 rounded-lg font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors"
          >
            进入
          </button>
        </form>
        <p className="mt-4 text-xs text-center text-slate-500 dark:text-slate-400">
          首次使用输入任意专属码即可注册，再次打开输入同一专属码登录
        </p>
      </div>
    </div>
  );
};

export default LoginScreen;

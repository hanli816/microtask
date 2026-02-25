import React, { useEffect } from 'react';

interface DashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * 看见大盘弹窗组件
 * 用于展示Metabase仪表盘的iframe嵌入
 * 支持 ESC 键关闭弹窗
 */
const DashboardModal: React.FC<DashboardModalProps> = ({ isOpen, onClose }) => {
  // 监听 ESC 键关闭弹窗
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    // 添加键盘事件监听器
    document.addEventListener('keydown', handleEscape);

    // 清理函数：组件卸载或弹窗关闭时移除事件监听器
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-[95vw] h-[95vh] border border-slate-200 dark:border-slate-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗头部 */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-[18px] font-bold text-slate-800 dark:text-slate-200">看见大盘</h2>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="关闭"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* iframe容器 */}
        <div className="flex-1 overflow-hidden p-4">
          <iframe
            src="https://metabase.kanjian.com/public/dashboard/5cf50d09-0ee7-4e41-be3f-9ef9869e5dfe"
            frameBorder="0"
            width="100%"
            height="100%"
            allowTransparency
            className="rounded-lg"
            title="看见大盘"
          />
        </div>
      </div>
    </div>
  );
};

export default DashboardModal;

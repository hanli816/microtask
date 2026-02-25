import React, { useState, useEffect, useRef } from 'react';
import { Bookmark, BookmarkGroup } from '../types';
import {
  isCloudEnabled,
  getOrCreateUserId,
  getLocalBookmarksKey,
  getLocalBookmarkGroupsKey,
  fetchBookmarksFromCloud,
  fetchBookmarkGroupsFromCloud,
  insertBookmarkToCloud,
  updateBookmarkInCloud,
  deleteBookmarkFromCloud,
  insertBookmarkGroupToCloud,
  updateBookmarkGroupInCloud,
  deleteBookmarkGroupFromCloud,
  subscribeBookmarksRealtime,
  subscribeBookmarkGroupsRealtime,
} from '../services/supabase';

interface BookmarksModalProps {
  isOpen: boolean;
  onClose: () => void;
  userCode: string;
}

/**
 * 我的收藏弹窗组件
 * 支持收藏链接管理、分组管理、拖拽排序
 */
const BookmarksModal: React.FC<BookmarksModalProps> = ({ isOpen, onClose, userCode }) => {
  const localBookmarksKey = getLocalBookmarksKey(userCode);
  const localGroupsKey = getLocalBookmarkGroupsKey(userCode);

  // 云端直连：以云端为唯一数据源，初始为空，由 useEffect 拉取；未配置云端时从 localStorage 读
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => {
    if (isCloudEnabled) return [];
    try {
      const saved = localStorage.getItem(localBookmarksKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {
      console.error('Failed to load bookmarks from localStorage', e);
    }
    return [];
  });
  
  const [groups, setGroups] = useState<BookmarkGroup[]>(() => {
    if (isCloudEnabled) return [];
    try {
      const saved = localStorage.getItem(localGroupsKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {
      console.error('Failed to load groups from localStorage', e);
    }
    return [];
  });
  
  const [bookmarksLoading, setBookmarksLoading] = useState<boolean>(isCloudEnabled);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
  const [editingGroup, setEditingGroup] = useState<BookmarkGroup | null>(null);
  const [showAddBookmark, setShowAddBookmark] = useState(false);
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [newBookmarkUrl, setNewBookmarkUrl] = useState('');
  const [newBookmarkTitle, setNewBookmarkTitle] = useState('');
  const [newBookmarkGroupId, setNewBookmarkGroupId] = useState('default');
  const [newGroupName, setNewGroupName] = useState('');
  const [draggedBookmark, setDraggedBookmark] = useState<Bookmark | null>(null);
  const [dragOverGroupId, setDragOverGroupId] = useState<string | null>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  
  // 底部快速添加输入框
  const [quickUrl, setQuickUrl] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const quickUrlInputRef = useRef<HTMLInputElement>(null);
  const isInitialMount = useRef(true);

  // 云端直连：首次加载从云端拉取，并订阅 Realtime
  useEffect(() => {
    if (!isOpen || !isCloudEnabled) return;
    const userId = getOrCreateUserId();
    let cancelled = false;
    (async () => {
      const [bookmarksList, groupsList] = await Promise.all([
        fetchBookmarksFromCloud(userId),
        fetchBookmarkGroupsFromCloud(userId),
      ]);
      if (cancelled) return;
      setBookmarks(bookmarksList ?? []);
      setGroups(groupsList ?? []);
      setBookmarksLoading(false);
    })();
    
    const unsubBookmarks = subscribeBookmarksRealtime(userId, (next) => {
      if (cancelled) return;
      setBookmarks(next);
    });
    
    const unsubGroups = subscribeBookmarkGroupsRealtime(userId, (next) => {
      if (cancelled) return;
      setGroups(next);
    });
    
    return () => {
      cancelled = true;
      unsubBookmarks();
      unsubGroups();
    };
  }, [isOpen, userCode]);

  // 仅本地模式：加载数据
  useEffect(() => {
    if (!isOpen || isCloudEnabled) return;
    loadBookmarks();
    loadGroups();
  }, [isOpen, userCode]);

  // 监听 ESC 键关闭弹窗
  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const loadBookmarks = () => {
    try {
      const saved = localStorage.getItem(localBookmarksKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setBookmarks(Array.isArray(parsed) ? parsed : []);
      } else {
        setBookmarks([]);
      }
    } catch (e) {
      console.error('Failed to load bookmarks', e);
      setBookmarks([]);
    }
  };

  const loadGroups = () => {
    try {
      const saved = localStorage.getItem(localGroupsKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setGroups(Array.isArray(parsed) ? parsed : []);
      } else {
        setGroups([]);
      }
    } catch (e) {
      console.error('Failed to load groups', e);
      setGroups([]);
    }
  };

  // 仅本地模式：保存数据
  const saveBookmarks = (newBookmarks: Bookmark[]) => {
    if (isCloudEnabled) return; // 云端直连时不写本地
    localStorage.setItem(localBookmarksKey, JSON.stringify(newBookmarks));
    setBookmarks(newBookmarks);
  };

  const saveGroups = (newGroups: BookmarkGroup[]) => {
    if (isCloudEnabled) return; // 云端直连时不写本地
    localStorage.setItem(localGroupsKey, JSON.stringify(newGroups));
    setGroups(newGroups);
  };

  // 获取URL标题
  const fetchUrlTitle = async (url: string): Promise<string> => {
    try {
      // 先尝试使用CORS代理获取标题
      const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时
      
      const response = await fetch(proxyUrl, { 
        signal: controller.signal,
        headers: {
          'Accept': 'text/html'
        }
      });
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const data = await response.json();
        if (data.contents) {
          const html = data.contents;
          // 尝试多种方式匹配标题
          let match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
          if (!match) {
            match = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
          }
          if (!match) {
            match = html.match(/<meta\s+name=["']twitter:title["']\s+content=["']([^"']+)["']/i);
          }
          if (match && match[1]) {
            const title = match[1].trim();
            // 清理标题中的特殊字符
            return title.replace(/\s+/g, ' ').substring(0, 100);
          }
        }
      }
    } catch (error) {
      // 静默失败，使用URL作为默认标题
      console.log('无法自动获取网页标题，将使用URL作为默认名称');
    }
    
    // 如果无法获取标题，返回URL的域名部分或URL本身
    try {
      const urlObj = new URL(url);
      // 返回域名，去掉www前缀
      return urlObj.hostname.replace(/^www\./, '');
    } catch {
      // 如果URL格式不正确，返回原始URL（截取前50个字符）
      return url.length > 50 ? url.substring(0, 50) + '...' : url;
    }
  };

  // 添加收藏（通用函数）
  const addBookmarkInternal = async (url: string, title: string, groupId: string = 'default') => {
    if (!url.trim()) return;
    
    let finalTitle = title.trim();
    if (!finalTitle) {
      // 尝试获取URL标题
      finalTitle = await fetchUrlTitle(url);
    }

    const newBookmark: Bookmark = {
      id: Math.random().toString(36).substring(2, 9),
      url: url.trim(),
      title: finalTitle || '未命名链接',
      groupId: groupId,
      createdAt: Date.now(),
      order: bookmarks.length,
    };

    if (isCloudEnabled) {
      const saved = await insertBookmarkToCloud(getOrCreateUserId(), newBookmark);
      if (saved) setBookmarks(prev => [...prev, saved]);
    } else {
      const updated = [...bookmarks, newBookmark];
      saveBookmarks(updated);
    }
    
    return true;
  };

  // 添加收藏（从对话框）
  const handleAddBookmark = async () => {
    await addBookmarkInternal(newBookmarkUrl, newBookmarkTitle, newBookmarkGroupId);
    setNewBookmarkUrl('');
    setNewBookmarkTitle('');
    setNewBookmarkGroupId('default');
    setShowAddBookmark(false);
  };

  // 快速添加收藏（从底部输入框）
  const handleQuickAdd = async () => {
    if (!quickUrl.trim()) return;
    await addBookmarkInternal(quickUrl, quickTitle, 'default');
    setQuickUrl('');
    setQuickTitle('');
    quickUrlInputRef.current?.focus();
  };

  // 编辑收藏
  const handleEditBookmark = (bookmark: Bookmark) => {
    setEditingBookmark(bookmark);
    setNewBookmarkUrl(bookmark.url);
    setNewBookmarkTitle(bookmark.title);
    setNewBookmarkGroupId(bookmark.groupId);
    setShowAddBookmark(true);
  };

  // 保存编辑
  const handleSaveEdit = async () => {
    if (!editingBookmark) return;
    
    if (isCloudEnabled) {
      const ok = await updateBookmarkInCloud(getOrCreateUserId(), editingBookmark.id, {
        url: newBookmarkUrl.trim(),
        title: newBookmarkTitle.trim() || editingBookmark.title,
        groupId: newBookmarkGroupId,
      });
      if (ok) {
        setBookmarks(prev => prev.map(b => 
          b.id === editingBookmark.id 
            ? { ...b, url: newBookmarkUrl.trim(), title: newBookmarkTitle.trim() || b.title, groupId: newBookmarkGroupId }
            : b
        ));
      }
    } else {
      const updated = bookmarks.map(b => 
        b.id === editingBookmark.id 
          ? { ...b, url: newBookmarkUrl.trim(), title: newBookmarkTitle.trim() || b.title, groupId: newBookmarkGroupId }
          : b
      );
      saveBookmarks(updated);
    }
    
    setEditingBookmark(null);
    setNewBookmarkUrl('');
    setNewBookmarkTitle('');
    setNewBookmarkGroupId('default');
    setShowAddBookmark(false);
  };

  // 删除收藏
  const handleDeleteBookmark = async (id: string) => {
    if (!confirm('确定要删除这个收藏吗？')) return;
    
    if (isCloudEnabled) {
      const ok = await deleteBookmarkFromCloud(getOrCreateUserId(), id);
      if (ok) setBookmarks(prev => prev.filter(b => b.id !== id));
    } else {
      const updated = bookmarks.filter(b => b.id !== id);
      saveBookmarks(updated);
    }
  };

  // 添加分组
  const handleAddGroup = async () => {
    if (!newGroupName.trim()) return;
    
    const newGroup: BookmarkGroup = {
      id: Math.random().toString(36).substring(2, 9),
      name: newGroupName.trim(),
      order: groups.length,
      createdAt: Date.now(),
    };

    if (isCloudEnabled) {
      const saved = await insertBookmarkGroupToCloud(getOrCreateUserId(), newGroup);
      if (saved) setGroups(prev => [...prev, saved]);
    } else {
      const updated = [...groups, newGroup];
      saveGroups(updated);
    }
    
    setNewGroupName('');
    setShowAddGroup(false);
  };

  // 编辑分组
  const handleEditGroup = (group: BookmarkGroup) => {
    setEditingGroup(group);
    setNewGroupName(group.name);
    setShowAddGroup(true);
  };

  // 保存分组编辑
  const handleSaveGroupEdit = async () => {
    if (!editingGroup) return;
    
    if (isCloudEnabled) {
      const ok = await updateBookmarkGroupInCloud(getOrCreateUserId(), editingGroup.id, {
        name: newGroupName.trim(),
      });
      if (ok) {
        setGroups(prev => prev.map(g => 
          g.id === editingGroup.id ? { ...g, name: newGroupName.trim() } : g
        ));
      }
    } else {
      const updated = groups.map(g => 
        g.id === editingGroup.id ? { ...g, name: newGroupName.trim() } : g
      );
      saveGroups(updated);
    }
    
    setEditingGroup(null);
    setNewGroupName('');
    setShowAddGroup(false);
  };

  // 删除分组
  const handleDeleteGroup = async (groupId: string) => {
    if (groupId === 'default') {
      alert('默认分组不能删除');
      return;
    }
    if (!confirm('删除分组后，该分组下的收藏将移动到默认分组。确定要删除吗？')) return;
    
    if (isCloudEnabled) {
      const userId = getOrCreateUserId();
      // 将该分组下的收藏移动到默认分组
      const bookmarksToUpdate = bookmarks.filter(b => b.groupId === groupId);
      for (const bookmark of bookmarksToUpdate) {
        await updateBookmarkInCloud(userId, bookmark.id, { groupId: 'default' });
      }
      // 删除分组
      const ok = await deleteBookmarkGroupFromCloud(userId, groupId);
      if (ok) {
        setGroups(prev => prev.filter(g => g.id !== groupId));
        setBookmarks(prev => prev.map(b => 
          b.groupId === groupId ? { ...b, groupId: 'default' } : b
        ));
      }
    } else {
      // 将该分组下的收藏移动到默认分组
      const updatedBookmarks = bookmarks.map(b => 
        b.groupId === groupId ? { ...b, groupId: 'default' } : b
      );
      saveBookmarks(updatedBookmarks);
      
      // 删除分组
      const updatedGroups = groups.filter(g => g.id !== groupId);
      saveGroups(updatedGroups);
    }
  };

  // 拖拽开始
  const handleDragStart = (e: React.DragEvent, bookmark: Bookmark) => {
    setDraggedBookmark(bookmark);
    e.dataTransfer.effectAllowed = 'move';
  };

  // 拖拽结束
  const handleDragEnd = () => {
    setDraggedBookmark(null);
    setDragOverGroupId(null);
  };

  // 拖拽悬停
  const handleDragOver = (e: React.DragEvent, groupId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverGroupId(groupId);
  };

  // 放置
  const handleDrop = async (e: React.DragEvent, targetGroupId: string) => {
    e.preventDefault();
    if (!draggedBookmark) return;
    
    if (isCloudEnabled) {
      const ok = await updateBookmarkInCloud(getOrCreateUserId(), draggedBookmark.id, {
        groupId: targetGroupId,
      });
      if (ok) {
        setBookmarks(prev => prev.map(b => 
          b.id === draggedBookmark.id ? { ...b, groupId: targetGroupId } : b
        ));
      }
    } else {
      const updated = bookmarks.map(b => 
        b.id === draggedBookmark.id ? { ...b, groupId: targetGroupId } : b
      );
      saveBookmarks(updated);
    }
    
    setDraggedBookmark(null);
    setDragOverGroupId(null);
  };

  // 获取分组下的收藏
  const getBookmarksByGroup = (groupId: string) => {
    return bookmarks
      .filter(b => b.groupId === groupId)
      .sort((a, b) => a.order - b.order);
  };

  // 获取所有分组（包括默认分组）
  const getAllGroups = (): Array<BookmarkGroup | { id: string; name: string }> => {
    const defaultGroup = { id: 'default', name: '默认分组' };
    const sortedGroups = [...groups].sort((a, b) => a.order - b.order);
    return [defaultGroup, ...sortedGroups];
  };

  if (!isOpen) return null;

  const allGroups = getAllGroups();

  return (
    <div 
      className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-2"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-[98vw] h-[98vh] border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗头部 */}
        <div className="flex items-center justify-between p-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-[16px] font-bold text-slate-800 dark:text-slate-200">我的收藏</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setShowAddGroup(true);
                setEditingGroup(null);
                setNewGroupName('');
              }}
              className="px-3 py-1.5 text-[11px] font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              + 新建分组
            </button>
            <button
              onClick={() => {
                setShowAddBookmark(true);
                setEditingBookmark(null);
                setNewBookmarkUrl('');
                setNewBookmarkTitle('');
                setNewBookmarkGroupId('default');
                setTimeout(() => urlInputRef.current?.focus(), 100);
              }}
              className="px-3 py-1.5 text-[11px] font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              + 添加收藏
            </button>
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
        </div>

        {/* 添加/编辑分组对话框 */}
        {showAddGroup && (
          <div className="absolute inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center">
            <div 
              className="bg-white dark:bg-slate-900 rounded-lg shadow-xl p-4 w-full max-w-md border border-slate-200 dark:border-slate-800"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-[14px] font-bold mb-3 text-slate-800 dark:text-slate-200">
                {editingGroup ? '编辑分组' : '新建分组'}
              </h3>
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    editingGroup ? handleSaveGroupEdit() : handleAddGroup();
                  } else if (e.key === 'Escape') {
                    setShowAddGroup(false);
                    setEditingGroup(null);
                    setNewGroupName('');
                  }
                }}
                placeholder="输入分组名称"
                className="w-full px-3 py-2 text-[12px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 mb-3"
                autoFocus
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowAddGroup(false);
                    setEditingGroup(null);
                    setNewGroupName('');
                  }}
                  className="px-4 py-1.5 text-[11px] font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  取消
                </button>
                <button
                  onClick={editingGroup ? handleSaveGroupEdit : handleAddGroup}
                  className="px-4 py-1.5 text-[11px] font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                >
                  {editingGroup ? '保存' : '创建'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 添加/编辑收藏对话框 */}
        {showAddBookmark && (
          <div className="absolute inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center">
            <div 
              className="bg-white dark:bg-slate-900 rounded-lg shadow-xl p-4 w-full max-w-md border border-slate-200 dark:border-slate-800"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-[14px] font-bold mb-3 text-slate-800 dark:text-slate-200">
                {editingBookmark ? '编辑收藏' : '添加收藏'}
              </h3>
              <input
                ref={urlInputRef}
                type="url"
                value={newBookmarkUrl}
                onChange={(e) => setNewBookmarkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    editingBookmark ? handleSaveEdit() : handleAddBookmark();
                  } else if (e.key === 'Escape') {
                    setShowAddBookmark(false);
                    setEditingBookmark(null);
                    setNewBookmarkUrl('');
                    setNewBookmarkTitle('');
                  }
                }}
                placeholder="输入链接URL"
                className="w-full px-3 py-2 text-[12px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 mb-2"
              />
              <input
                type="text"
                value={newBookmarkTitle}
                onChange={(e) => setNewBookmarkTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    editingBookmark ? handleSaveEdit() : handleAddBookmark();
                  }
                }}
                placeholder="输入名称（留空将自动识别）"
                className="w-full px-3 py-2 text-[12px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 mb-2"
              />
              <select
                value={newBookmarkGroupId}
                onChange={(e) => setNewBookmarkGroupId(e.target.value)}
                className="w-full px-3 py-2 text-[12px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 mb-3"
              >
                {allGroups.map(group => (
                  <option key={group.id} value={group.id}>{group.name}</option>
                ))}
              </select>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowAddBookmark(false);
                    setEditingBookmark(null);
                    setNewBookmarkUrl('');
                    setNewBookmarkTitle('');
                  }}
                  className="px-4 py-1.5 text-[11px] font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  取消
                </button>
                <button
                  onClick={editingBookmark ? handleSaveEdit : handleAddBookmark}
                  className="px-4 py-1.5 text-[11px] font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                >
                  {editingBookmark ? '保存' : '添加'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 内容区域 - 按分组展示 */}
        <div className="flex-1 overflow-y-auto p-4">
          {bookmarksLoading ? (
            <div className="text-center text-slate-400 dark:text-slate-500 text-[12px] py-8">
              加载中…
            </div>
          ) : allGroups.length === 0 ? (
            <div className="text-center text-slate-400 dark:text-slate-500 text-[12px] py-8">
              还没有收藏，点击右上角"添加收藏"开始吧
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
              {allGroups.map((group) => {
                const groupBookmarks = getBookmarksByGroup(group.id);
                const isDragOver = dragOverGroupId === group.id;
                
                return (
                  <div
                    key={group.id}
                    className={`border rounded-lg p-3 bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 min-h-[200px] transition-colors ${
                      isDragOver ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : ''
                    }`}
                    onDragOver={(e) => handleDragOver(e, group.id)}
                    onDrop={(e) => handleDrop(e, group.id)}
                    onDragLeave={() => setDragOverGroupId(null)}
                  >
                    {/* 分组标题 */}
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                      <h3 className="text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                        {group.name} ({groupBookmarks.length})
                      </h3>
                      {group.id !== 'default' && (
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditGroup(group as BookmarkGroup)}
                            className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded"
                            title="编辑分组"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteGroup(group.id)}
                            className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                            title="删除分组"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 分组下的收藏列表 */}
                    <div className="space-y-1.5">
                      {groupBookmarks.length === 0 ? (
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 py-4 text-center">
                          拖拽收藏到这里
                        </div>
                      ) : (
                        groupBookmarks.map((bookmark) => (
                          <div
                            key={bookmark.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, bookmark)}
                            onDragEnd={handleDragEnd}
                            className={`group flex items-center gap-2 p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-sm transition-all cursor-move ${
                              draggedBookmark?.id === bookmark.id ? 'opacity-50' : ''
                            }`}
                          >
                            {/* 名称和链接在同一行 */}
                            <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                              {/* 名称 - 更大更突出 */}
                              <a
                                href={bookmark.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-[13px] font-semibold text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 hover:underline truncate"
                                title={bookmark.title}
                              >
                                {bookmark.title}
                              </a>
                              {/* 链接 - 更小，与名称在同一列 */}
                              <a
                                href={bookmark.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-[10px] text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 truncate"
                                title={bookmark.url}
                              >
                                {bookmark.url}
                              </a>
                            </div>
                            {/* 操作按钮 */}
                            <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditBookmark(bookmark);
                                }}
                                className="p-0.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded"
                                title="编辑"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteBookmark(bookmark.id);
                                }}
                                className="p-0.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                                title="删除"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 底部快速添加输入框 */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-2 bg-slate-50 dark:bg-slate-900/50">
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleQuickAdd();
            }}
            className="flex flex-col items-center gap-1.5 max-w-md mx-auto"
          >
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleQuickAdd();
                }
              }}
              placeholder="名称（可选）"
              className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
            <div className="flex items-center gap-1.5 w-full">
              <input
                ref={quickUrlInputRef}
                type="url"
                value={quickUrl}
                onChange={(e) => setQuickUrl(e.target.value)}
                placeholder="输入链接URL"
                className="flex-1 px-2.5 py-1.5 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={!quickUrl.trim()}
                className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all flex-shrink-0 ${
                  quickUrl.trim()
                    ? 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                }`}
              >
                添加
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BookmarksModal;

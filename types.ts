
export enum TaskStatus {
  Todo = 'Todo',
  Done = 'Done'
}

export interface Task {
  id: string;
  title: string;
  date: string; // ISO string YYYY-MM-DD
  status: TaskStatus;
  createdAt: number;
}

export interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  isFocused: boolean;
}

/**
 * 收藏链接
 */
export interface Bookmark {
  id: string;
  url: string;
  title: string;
  groupId: string; // 所属分组ID，'default' 表示默认分组
  createdAt: number;
  order: number; // 排序序号
}

/**
 * 收藏分组
 */
export interface BookmarkGroup {
  id: string;
  name: string;
  order: number; // 排序序号
  createdAt: number;
}

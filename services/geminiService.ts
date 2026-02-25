/**
 * 本地快速解析任务输入
 * 支持常见的时间表达，无需调用AI，响应速度极快
 * @param userInput 用户输入的任务文本
 * @returns 解析后的任务信息，包含标题和日期
 */
export const parseTaskPrompt = (userInput: string): { title: string; date: string } => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // 默认返回今天
  let targetDate = new Date(today);
  let title = userInput.trim();
  
  // 匹配日期格式 YYYY-MM-DD
  const datePattern = /(\d{4}-\d{2}-\d{2})/;
  const dateMatch = userInput.match(datePattern);
  
  if (dateMatch) {
    const extractedDate = dateMatch[1];
    targetDate = new Date(extractedDate);
    title = userInput.replace(datePattern, '').trim();
  } else {
    // 匹配相对日期表达
    const lowerInput = userInput.toLowerCase();
    
    // 今天
    if (lowerInput.includes('今天') || lowerInput.includes('今日')) {
      targetDate = new Date(today);
      title = userInput.replace(/今天|今日/g, '').trim();
    }
    // 明天
    else if (lowerInput.includes('明天') || lowerInput.includes('明日')) {
      targetDate = new Date(today);
      targetDate.setDate(today.getDate() + 1);
      title = userInput.replace(/明天|明日/g, '').trim();
    }
    // 后天
    else if (lowerInput.includes('后天')) {
      targetDate = new Date(today);
      targetDate.setDate(today.getDate() + 2);
      title = userInput.replace(/后天/g, '').trim();
    }
    // 大后天
    else if (lowerInput.includes('大后天')) {
      targetDate = new Date(today);
      targetDate.setDate(today.getDate() + 3);
      title = userInput.replace(/大后天/g, '').trim();
    }
    // 下周X
    else {
      const weekDayMap: { [key: string]: number } = {
        '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 0, '天': 0,
        '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '0': 0, '7': 0
      };
      
      const nextWeekMatch = userInput.match(/下周([一二三四五六日天1-7])/);
      if (nextWeekMatch) {
        const dayOfWeek = weekDayMap[nextWeekMatch[1]];
        const currentDayOfWeek = today.getDay();
        let daysToAdd = dayOfWeek - currentDayOfWeek;
        if (daysToAdd <= 0) daysToAdd += 7; // 如果已经过了，就加7天到下下周
        targetDate = new Date(today);
        targetDate.setDate(today.getDate() + daysToAdd);
        title = userInput.replace(/下周[一二三四五六日天1-7]/g, '').trim();
      }
    }
  }
  
  // 格式化日期为 YYYY-MM-DD
  const year = targetDate.getFullYear();
  const month = String(targetDate.getMonth() + 1).padStart(2, '0');
  const day = String(targetDate.getDate()).padStart(2, '0');
  const dateStr = `${year}-${month}-${day}`;
  
  // 如果标题为空，使用原始输入
  if (!title) {
    title = userInput.trim();
  }
  
  return {
    title,
    date: dateStr
  };
};

/**
 * 数字格式化工具函数
 * 用于将大数字转换为带字母单位的简洁格式
 */

/**
 * 将数字转换为带单位的简洁格式
 * @param {number} num - 要格式化的数字
 * @param {number} precision - 小数位数，默认为1
 * @returns {string} 格式化后的字符串
 * 
 * 示例：
 * formatNumber(9999) => "9999"
 * formatNumber(12345) => "12.3K"
 * formatNumber(1234567) => "1.2M"
 * formatNumber(1234567890) => "1.2B"
 */
export function formatNumber(num, precision = 1) {
  if (num === null || num === undefined || isNaN(num)) {
    return '0';
  }

  const absNum = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  // 定义单位阈值和对应的字母
  const units = [
    { threshold: 1e12, suffix: 'T', name: '万亿' },  // Trillion
    { threshold: 1e9, suffix: 'B', name: '十亿' },   // Billion
    { threshold: 1e6, suffix: 'M', name: '百万' },   // Million
    { threshold: 1e4, suffix: 'K', name: '万' },     // Ten Thousand (修改为10000)
  ];

  // 查找合适的单位
  for (const unit of units) {
    if (absNum >= unit.threshold) {
      const value = absNum / unit.threshold;
      const formatted = value.toFixed(precision);
      // 移除不必要的小数点后的零
      const cleaned = parseFloat(formatted).toString();
      return `${sign}${cleaned}${unit.suffix}`;
    }
  }

  // 小于10000的数字直接返回
  return `${sign}${absNum}`;
}

/**
 * 中文数字格式化（万、亿）
 * @param {number} num - 要格式化的数字
 * @param {number} precision - 小数位数，默认为1
 * @returns {string} 格式化后的字符串
 * 
 * 示例：
 * formatNumberChinese(12345) => "1.2万"
 * formatNumberChinese(123456789) => "1.2亿"
 */
export function formatNumberChinese(num, precision = 1) {
  if (num === null || num === undefined || isNaN(num)) {
    return '0';
  }

  const absNum = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  // 中文单位
  const units = [
    { threshold: 1e8, suffix: '亿' },   // 亿
    { threshold: 1e4, suffix: '万' },   // 万
  ];

  // 查找合适的单位
  for (const unit of units) {
    if (absNum >= unit.threshold) {
      const value = absNum / unit.threshold;
      const formatted = value.toFixed(precision);
      // 移除不必要的小数点后的零
      const cleaned = parseFloat(formatted).toString();
      return `${sign}${cleaned}${unit.suffix}`;
    }
  }

  // 小于1万的数字直接返回
  return `${sign}${absNum}`;
}

/**
 * 智能数字格式化（根据数字大小自动选择最佳格式）
 * @param {number} num - 要格式化的数字
 * @param {object} options - 配置选项
 * @returns {string} 格式化后的字符串
 */
export function formatNumberSmart(num, options = {}) {
  const {
    precision = 1,
    useChineseUnits = false,
    showFullNumber = false,
    locale = 'zh-CN'
  } = options;

  if (num === null || num === undefined || isNaN(num)) {
    return '0';
  }

  // 如果要显示完整数字
  if (showFullNumber) {
    return num.toLocaleString(locale);
  }

  // 根据配置选择格式化方式
  if (useChineseUnits) {
    return formatNumberChinese(num, precision);
  } else {
    return formatNumber(num, precision);
  }
}

/**
 * 格式化百分比
 * @param {number} value - 数值
 * @param {number} total - 总数
 * @param {number} precision - 小数位数，默认为1
 * @returns {string} 百分比字符串
 */
export function formatPercentage(value, total, precision = 1) {
  if (!total || total === 0) {
    return '0%';
  }
  
  const percentage = (value / total) * 100;
  return `${percentage.toFixed(precision)}%`;
}

/**
 * 格式化文件大小
 * @param {number} bytes - 字节数
 * @param {number} precision - 小数位数，默认为1
 * @returns {string} 格式化后的文件大小
 */
export function formatFileSize(bytes, precision = 1) {
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(precision))} ${units[i]}`;
}

/**
 * 格式化时间（秒转换为可读格式）
 * @param {number} seconds - 秒数
 * @returns {string} 格式化后的时间字符串
 */
export function formatDuration(seconds) {
  if (seconds < 60) {
    return `${seconds}秒`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return remainingSeconds > 0 ? `${minutes}分${remainingSeconds}秒` : `${minutes}分`;
  } else if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return minutes > 0 ? `${hours}小时${minutes}分` : `${hours}小时`;
  } else {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    return hours > 0 ? `${days}天${hours}小时` : `${days}天`;
  }
}

// 默认导出主要的格式化函数
export default {
  formatNumber,
  formatNumberChinese,
  formatNumberSmart,
  formatPercentage,
  formatFileSize,
  formatDuration
}; 
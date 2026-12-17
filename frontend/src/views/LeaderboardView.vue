<template>
  <div class="leaderboard">
    <div class="header">
      <h1 class="title">阅读排行榜</h1>
      <p class="subtitle">记录每一份阅读的努力</p>
    </div>

    <div class="tabs">
      <button 
        v-for="tab in tabs" 
        :key="tab.key"
        @click="activeTab = tab.key"
        :class="['tab-btn', { active: activeTab === tab.key }]"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- 阅读页数排行 -->
    <div v-if="activeTab === 'pages'" class="leaderboard-content">
      <div v-if="loadingPages" class="loading">
        <div class="skeleton" v-for="i in 5" :key="i"></div>
      </div>
      
      <div v-else-if="pagesLeaderboard.length === 0" class="empty">
        <div class="empty-circle"></div>
        <h3 class="empty-title">暂无排行数据</h3>
        <p class="empty-subtitle">开始阅读，争夺榜首</p>
      </div>
      
      <div v-else class="ranking-list">
        <div 
          v-for="(user, index) in pagesLeaderboard.slice(0, 10)" 
          :key="user.username"
          :class="['ranking-item', getRankClass(index)]"
        >
          <div class="rank-number">
            <span class="rank">{{ index + 1 }}</span>
          </div>
          <div class="user-info">
            <h4 class="username">{{ user.username }}</h4>
            <p class="user-stats">总阅读页数</p>
          </div>
          <div class="score">
            <span class="score-number">{{ formatScore(user.total_pages_read) }}</span>
            <span class="score-unit">页</span>
          </div>
        </div>
        
        <!-- 省略提示 -->
        <div v-if="pagesLeaderboard.length > 10" class="omitted-section">
          <div class="omitted-indicator">
            <span class="dots">···</span>
            <span class="omitted-text">还有 {{ pagesLeaderboard.length - 10 }} 位同学在努力追赶</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 阅读书籍数排行 -->
    <div v-if="activeTab === 'books'" class="leaderboard-content">
      <div v-if="loadingBooks" class="loading">
        <div class="skeleton" v-for="i in 5" :key="i"></div>
      </div>
      
      <div v-else-if="booksLeaderboard.length === 0" class="empty">
        <div class="empty-circle"></div>
        <h3 class="empty-title">暂无排行数据</h3>
        <p class="empty-subtitle">多读书籍，丰富阅历</p>
      </div>
      
      <div v-else class="ranking-list">
        <div 
          v-for="(user, index) in booksLeaderboard.slice(0, 10)" 
          :key="user.username"
          :class="['ranking-item', getRankClass(index)]"
        >
          <div class="rank-number">
            <span class="rank">{{ index + 1 }}</span>
          </div>
          <div class="user-info">
            <h4 class="username">{{ user.username }}</h4>
            <p class="user-stats">阅读书籍数</p>
          </div>
          <div class="score">
            <span class="score-number">{{ formatScore(user.total_unique_books_read) }}</span>
            <span class="score-unit">本</span>
          </div>
        </div>
        
        <!-- 省略提示 -->
        <div v-if="booksLeaderboard.length > 10" class="omitted-section">
          <div class="omitted-indicator">
            <span class="dots">···</span>
            <span class="omitted-text">还有 {{ booksLeaderboard.length - 10 }} 位同学在努力追赶</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 热门书籍排行 -->
    <div v-if="activeTab === 'hotBooks'" class="leaderboard-content">
      <div v-if="loadingHotBooks" class="loading">
        <div class="skeleton" v-for="i in 5" :key="i"></div>
      </div>
      
      <div v-else-if="hotBooksLeaderboard.length === 0" class="empty">
        <div class="empty-circle"></div>
        <h3 class="empty-title">暂无热门书籍</h3>
        <p class="empty-subtitle">等待大家发掘好书</p>
      </div>
      
      <div v-else class="ranking-list">
        <div 
          v-for="(book, index) in hotBooksLeaderboard.slice(0, 10)" 
          :key="book.title"
          :class="['ranking-item', 'book-item', getRankClass(index)]"
        >
          <div class="rank-number">
            <span class="rank">{{ index + 1 }}</span>
          </div>
          <div class="book-info">
            <h4 class="book-title">{{ book.title }}</h4>
            <p class="book-author">{{ book.author }}</p>
          </div>
          <div class="score">
            <span class="score-number">{{ formatScore(book.times_read) }}</span>
            <span class="score-unit">次阅读</span>
          </div>
        </div>
        
        <!-- 省略提示 -->
        <div v-if="hotBooksLeaderboard.length > 10" class="omitted-section">
          <div class="omitted-indicator">
            <span class="dots">···</span>
            <span class="omitted-text">还有 {{ hotBooksLeaderboard.length - 10 }} 本好书等待发现</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="error" class="error-message">{{ error }}</div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import api from '../services/api';
import { formatNumberSmart } from '../utils/formatNumber';

const activeTab = ref('pages');
const error = ref(null);

const tabs = [
  { key: 'pages', label: '阅读页数' },
  { key: 'books', label: '书籍数量' },
  { key: 'hotBooks', label: '热门书籍' }
];

const pagesLeaderboard = ref([]);
const loadingPages = ref(false);

const booksLeaderboard = ref([]);
const loadingBooks = ref(false);

const hotBooksLeaderboard = ref([]);
const loadingHotBooks = ref(false);

const getRankClass = (index) => {
  if (index === 0) return 'first';
  if (index === 1) return 'second';
  if (index === 2) return 'third';
  return 'other';
};

const formatScore = (num) => {
  return formatNumberSmart(num, {
    precision: 1,
    useChineseUnits: false,
    showFullNumber: false
  });
};

const fetchDataForTab = async (tabName) => {
  error.value = null;
  
  if (tabName === 'pages') {
    loadingPages.value = true;
    try {
      const response = await api.get('/leaderboards/stars/pages?limit=20');
      pagesLeaderboard.value = response.data;
    } catch (err) { 
      error.value = '获取页数排行失败'; 
      console.error('Pages leaderboard error:', err); 
    }
    loadingPages.value = false;
  } else if (tabName === 'books') {
    loadingBooks.value = true;
    try {
      const response = await api.get('/leaderboards/readers/books?limit=20');
      booksLeaderboard.value = response.data;
    } catch (err) { 
      error.value = '获取书籍数排行失败'; 
      console.error('Books leaderboard error:', err); 
    }
    loadingBooks.value = false;
  } else if (tabName === 'hotBooks') {
    loadingHotBooks.value = true;
    try {
      const response = await api.get('/leaderboards/books/hot?limit=10');
      hotBooksLeaderboard.value = response.data;
    } catch (err) { 
      error.value = '获取热门书籍排行失败'; 
      console.error('Hot books error:', err); 
    }
    loadingHotBooks.value = false;
  }
};

watch(activeTab, (newTab) => {
  fetchDataForTab(newTab);
}, { immediate: true });

onMounted(() => {
  console.log('LeaderboardView mounted');
});

window.addEventListener('focus', () => {
  fetchDataForTab(activeTab.value);
});
</script>

<style scoped>
.leaderboard {
  max-width: 720px;
  margin: 0 auto;
  padding: 160px 48px 120px 48px;
  min-height: calc(100vh - 280px);
}

/* 头部 */
.header {
  text-align: center;
  margin-bottom: 80px;
}

.title {
  margin: 0 0 16px 0;
  font-size: 28px;
  font-weight: 300;
  color: #222;
  letter-spacing: 0.5px;
}

.subtitle {
  margin: 0;
  font-size: 16px;
  font-weight: 300;
  color: #999;
  letter-spacing: 0.3px;
}

/* 标签导航 */
.tabs {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-bottom: 60px;
  padding: 0;
  border-bottom: 1px solid #f0f0f0;
  background: #fafafa;
  border-radius: 1px;
  padding: 8px;
}

.tab-btn {
  padding: 12px 24px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 1px;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 0.3px;
  position: relative;
  min-width: 120px;
}

.tab-btn::before {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 2px;
  background: #000;
  transition: width 0.3s ease;
}

.tab-btn:hover {
  background: #f0f0f0;
  color: #333;
  border-color: #e8e8e8;
}

.tab-btn:hover::before {
  width: 100%;
}

.tab-btn.active {
  background: #000;
  color: #fff;
  border-color: #000;
  font-weight: 400;
}

.tab-btn.active::before {
  width: 100%;
  background: #fff;
}

/* 内容区域 */
.leaderboard-content {
  margin-top: 40px;
}

/* 加载状态 */
.loading {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.skeleton {
  height: 80px;
  background: linear-gradient(90deg, #fafafa 25%, #f0f0f0 50%, #fafafa 75%);
  background-size: 200% 100%;
  animation: loading 2s infinite ease-in-out;
  border-radius: 1px;
}

@keyframes loading {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* 空状态 */
.empty {
  text-align: center;
  padding: 120px 0;
}

.empty-circle {
  width: 1px;
  height: 1px;
  border-radius: 50%;
  background: #e8e8e8;
  margin: 0 auto 60px auto;
  position: relative;
}

.empty-circle::before {
  content: '';
  position: absolute;
  top: -30px;
  left: -30px;
  width: 60px;
  height: 60px;
  border: 1px solid #f0f0f0;
  border-radius: 50%;
}

.empty-title {
  margin: 0 0 12px 0;
  font-size: 18px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.3px;
}

.empty-subtitle {
  margin: 0;
  font-size: 14px;
  font-weight: 300;
  color: #999;
  letter-spacing: 0.3px;
}

/* 排行榜列表 */
.ranking-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 40px;
}

.ranking-item {
  display: flex;
  align-items: center;
  padding: 20px 24px;
  background: #fafafa;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
  transition: all 0.3s ease;
}

.ranking-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0,0,0,0.08);
  background: #f8f8f8;
}

/* 第一名样式 - 最宽大 */
.ranking-item.first {
  padding: 32px 40px;
  background: linear-gradient(135deg, #fafafa 0%, #f0f0f0 100%);
  border: 2px solid #333;
  border-radius: 12px;
  transform: scale(1.02);
}

.ranking-item.first:hover {
  transform: scale(1.02) translateY(-3px);
  box-shadow: 0 8px 24px rgba(0,0,0,0.12);
}

/* 第二名样式 - 中等大小 */
.ranking-item.second {
  padding: 26px 32px;
  background: linear-gradient(135deg, #fafafa 0%, #f5f5f5 100%);
  border: 1px solid #666;
  border-radius: 10px;
  transform: scale(1.01);
}

.ranking-item.second:hover {
  transform: scale(1.01) translateY(-2px);
  box-shadow: 0 6px 20px rgba(0,0,0,0.1);
}

/* 第三名样式 - 最小 */
.ranking-item.third {
  padding: 22px 28px;
  background: linear-gradient(135deg, #fafafa 0%, #f8f8f8 100%);
  border: 1px solid #999;
  border-radius: 9px;
}

.ranking-item.third:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 18px rgba(0,0,0,0.09);
}

.rank-number {
  width: 60px;
  display: flex;
  justify-content: center;
  margin-right: 24px;
  flex-shrink: 0;
}

.rank {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.3px;
  background: #e8e8e8;
  color: #666;
}

/* 第一名排名样式 */
.ranking-item.first .rank {
  width: 48px;
  height: 48px;
  font-size: 20px;
  font-weight: 600;
  background: #333;
  color: white;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
}

/* 第二名排名样式 */
.ranking-item.second .rank {
  width: 42px;
  height: 42px;
  font-size: 17px;
  font-weight: 600;
  background: #666;
  color: white;
  box-shadow: 0 2px 6px rgba(0,0,0,0.15);
}

/* 第三名排名样式 */
.ranking-item.third .rank {
  width: 38px;
  height: 38px;
  font-size: 15px;
  font-weight: 600;
  background: #999;
  color: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.user-info,
.book-info {
  flex: 1;
  margin-right: 24px;
  min-width: 0;
}

.username,
.book-title {
  margin: 0 0 4px 0;
  font-size: 16px;
  font-weight: 400;
  color: #222;
  letter-spacing: 0.3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 第一名用户名/书名样式 */
.ranking-item.first .username,
.ranking-item.first .book-title {
  font-size: 22px;
  font-weight: 600;
  color: #111;
  margin-bottom: 8px;
}

/* 第二名用户名/书名样式 */
.ranking-item.second .username,
.ranking-item.second .book-title {
  font-size: 19px;
  font-weight: 500;
  color: #222;
  margin-bottom: 6px;
}

/* 第三名用户名/书名样式 */
.ranking-item.third .username,
.ranking-item.third .book-title {
  font-size: 17px;
  font-weight: 500;
  color: #333;
  margin-bottom: 5px;
}

.user-stats,
.book-author {
  margin: 0;
  font-size: 12px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.2px;
}

/* 第一名统计信息样式 */
.ranking-item.first .user-stats,
.ranking-item.first .book-author {
  font-size: 15px;
  font-weight: 400;
  color: #666;
}

/* 第二名统计信息样式 */
.ranking-item.second .user-stats,
.ranking-item.second .book-author {
  font-size: 14px;
  font-weight: 400;
  color: #777;
}

/* 第三名统计信息样式 */
.ranking-item.third .user-stats,
.ranking-item.third .book-author {
  font-size: 13px;
  font-weight: 400;
  color: #888;
}

.score {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  text-align: right;
  flex-shrink: 0;
}

.score-number {
  font-size: 18px;
  font-weight: 400;
  color: #333;
  letter-spacing: 0.3px;
}

/* 第一名分数样式 */
.ranking-item.first .score-number {
  font-size: 28px;
  font-weight: 600;
  color: #111;
}

/* 第二名分数样式 */
.ranking-item.second .score-number {
  font-size: 24px;
  font-weight: 500;
  color: #222;
}

/* 第三名分数样式 */
.ranking-item.third .score-number {
  font-size: 21px;
  font-weight: 500;
  color: #333;
}

.score-unit {
  font-size: 11px;
  font-weight: 300;
  color: #aaa;
  letter-spacing: 0.3px;
  margin-top: 2px;
}

/* 第一名单位样式 */
.ranking-item.first .score-unit {
  font-size: 14px;
  font-weight: 400;
  color: #666;
  margin-top: 4px;
}

/* 第二名单位样式 */
.ranking-item.second .score-unit {
  font-size: 13px;
  font-weight: 400;
  color: #777;
  margin-top: 3px;
}

/* 第三名单位样式 */
.ranking-item.third .score-unit {
  font-size: 12px;
  font-weight: 400;
  color: #888;
  margin-top: 3px;
}

/* 省略提示区域 */
.omitted-section {
  text-align: center;
  padding: 32px 0;
  margin-top: 16px;
}

.omitted-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 16px 24px;
  background: #f8f8f8;
  border-radius: 24px;
  border: 1px solid #f0f0f0;
  max-width: 400px;
  margin: 0 auto;
}

.dots {
  font-size: 20px;
  color: #ccc;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

.omitted-text {
  font-size: 14px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.2px;
}

/* 错误信息 */
.error-message {
  text-align: center;
  padding: 40px 0;
  font-size: 14px;
  font-weight: 300;
  color: #999;
  letter-spacing: 0.3px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .leaderboard {
    padding: 120px 24px 80px 24px;
  }
  
  .header {
    margin-bottom: 60px;
  }
  
  .title {
    font-size: 24px;
  }
  
  .subtitle {
    font-size: 14px;
  }
  
  .tabs {
    margin-bottom: 40px;
  }
  
  .tab-btn {
    padding: 12px 24px;
    font-size: 13px;
  }
  
  .ranking-list {
    gap: 6px;
    margin-top: 32px;
  }
  
  .ranking-item {
    padding: 16px 20px;
  }
  
  /* 第一名移动端样式 */
  .ranking-item.first {
    padding: 24px 28px;
    transform: scale(1.01);
  }
  
  .ranking-item.first:hover {
    transform: scale(1.01) translateY(-2px);
  }
  
  /* 第二名移动端样式 */
  .ranking-item.second {
    padding: 20px 24px;
    transform: scale(1.005);
  }
  
  .ranking-item.second:hover {
    transform: scale(1.005) translateY(-2px);
  }
  
  /* 第三名移动端样式 */
  .ranking-item.third {
    padding: 18px 22px;
  }
  
  .rank-number {
    width: 50px;
    margin-right: 16px;
  }
  
  .rank {
    width: 32px;
    height: 32px;
    font-size: 12px;
  }
  
  /* 第一名排名移动端样式 */
  .ranking-item.first .rank {
    width: 40px;
    height: 40px;
    font-size: 16px;
  }
  
  /* 第二名排名移动端样式 */
  .ranking-item.second .rank {
    width: 36px;
    height: 36px;
    font-size: 14px;
  }
  
  /* 第三名排名移动端样式 */
  .ranking-item.third .rank {
    width: 34px;
    height: 34px;
    font-size: 13px;
  }
  
  .user-info,
  .book-info {
    margin-right: 16px;
  }
  
  .username,
  .book-title {
    font-size: 14px;
  }
  
  /* 第一名用户名移动端样式 */
  .ranking-item.first .username,
  .ranking-item.first .book-title {
    font-size: 18px;
    margin-bottom: 6px;
  }
  
  /* 第二名用户名移动端样式 */
  .ranking-item.second .username,
  .ranking-item.second .book-title {
    font-size: 16px;
    margin-bottom: 5px;
  }
  
  /* 第三名用户名移动端样式 */
  .ranking-item.third .username,
  .ranking-item.third .book-title {
    font-size: 15px;
    margin-bottom: 4px;
  }
  
  .user-stats,
  .book-author {
    font-size: 11px;
  }
  
  /* 第一名统计信息移动端样式 */
  .ranking-item.first .user-stats,
  .ranking-item.first .book-author {
    font-size: 13px;
  }
  
  /* 第二名统计信息移动端样式 */
  .ranking-item.second .user-stats,
  .ranking-item.second .book-author {
    font-size: 12px;
  }
  
  .score-number {
    font-size: 16px;
  }
  
  /* 第一名分数移动端样式 */
  .ranking-item.first .score-number {
    font-size: 22px;
  }
  
  /* 第二名分数移动端样式 */
  .ranking-item.second .score-number {
    font-size: 19px;
  }
  
  /* 第三名分数移动端样式 */
  .ranking-item.third .score-number {
    font-size: 17px;
  }
  
  .score-unit {
    font-size: 10px;
  }
  
  /* 第一名单位移动端样式 */
  .ranking-item.first .score-unit {
    font-size: 12px;
  }
  
  /* 第二名单位移动端样式 */
  .ranking-item.second .score-unit {
    font-size: 11px;
  }
  
  .omitted-section {
    padding: 24px 0;
    margin-top: 12px;
  }
  
  .omitted-indicator {
    padding: 12px 16px;
    gap: 8px;
  }
  
  .omitted-text {
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .leaderboard {
    padding: 100px 16px 60px 16px;
  }
  
  .header {
    margin-bottom: 40px;
  }
  
  .title {
    font-size: 20px;
  }
  
  .tabs {
    margin-bottom: 32px;
    gap: 0;
  }
  
  .tab-btn {
    padding: 10px 16px;
    font-size: 12px;
  }
  
  .ranking-list {
    gap: 4px;
    margin-top: 24px;
  }
  
  .ranking-item {
    padding: 12px 16px;
  }
  
  /* 第一名小屏样式 */
  .ranking-item.first {
    padding: 18px 20px;
    transform: none;
  }
  
  .ranking-item.first:hover {
    transform: translateY(-1px);
  }
  
  /* 第二名小屏样式 */
  .ranking-item.second {
    padding: 15px 18px;
    transform: none;
  }
  
  .ranking-item.second:hover {
    transform: translateY(-1px);
  }
  
  /* 第三名小屏样式 */
  .ranking-item.third {
    padding: 14px 17px;
  }
  
  .rank-number {
    width: 40px;
    margin-right: 12px;
  }
  
  .rank {
    width: 28px;
    height: 28px;
    font-size: 11px;
  }
  
  /* 第一名排名小屏样式 */
  .ranking-item.first .rank {
    width: 34px;
    height: 34px;
    font-size: 14px;
  }
  
  /* 第二名排名小屏样式 */
  .ranking-item.second .rank {
    width: 31px;
    height: 31px;
    font-size: 12px;
  }
  
  /* 第三名排名小屏样式 */
  .ranking-item.third .rank {
    width: 29px;
    height: 29px;
    font-size: 11px;
  }
  
  .user-info,
  .book-info {
    margin-right: 12px;
  }
  
  .username,
  .book-title {
    font-size: 13px;
  }
  
  /* 第一名用户名小屏样式 */
  .ranking-item.first .username,
  .ranking-item.first .book-title {
    font-size: 16px;
    margin-bottom: 4px;
  }
  
  /* 第二名用户名小屏样式 */
  .ranking-item.second .username,
  .ranking-item.second .book-title {
    font-size: 14px;
    margin-bottom: 3px;
  }
  
  /* 第三名用户名小屏样式 */
  .ranking-item.third .username,
  .ranking-item.third .book-title {
    font-size: 13px;
    margin-bottom: 3px;
  }
  
  .user-stats,
  .book-author {
    font-size: 10px;
  }
  
  /* 第一名统计信息小屏样式 */
  .ranking-item.first .user-stats,
  .ranking-item.first .book-author {
    font-size: 12px;
  }
  
  /* 第二名统计信息小屏样式 */
  .ranking-item.second .user-stats,
  .ranking-item.second .book-author {
    font-size: 11px;
  }
  
  .score-number {
    font-size: 14px;
  }
  
  /* 第一名分数小屏样式 */
  .ranking-item.first .score-number {
    font-size: 18px;
  }
  
  /* 第二名分数小屏样式 */
  .ranking-item.second .score-number {
    font-size: 16px;
  }
  
  /* 第三名分数小屏样式 */
  .ranking-item.third .score-number {
    font-size: 15px;
  }
  
  .score-unit {
    font-size: 9px;
  }
  
  /* 第一名单位小屏样式 */
  .ranking-item.first .score-unit {
    font-size: 11px;
  }
  
  /* 第二名单位小屏样式 */
  .ranking-item.second .score-unit {
    font-size: 10px;
  }
  
  .omitted-section {
    padding: 20px 0;
    margin-top: 8px;
  }
  
  .omitted-indicator {
    padding: 10px 12px;
    gap: 6px;
  }
  
  .dots {
    font-size: 16px;
  }
  
  .omitted-text {
    font-size: 11px;
  }
}
</style> 
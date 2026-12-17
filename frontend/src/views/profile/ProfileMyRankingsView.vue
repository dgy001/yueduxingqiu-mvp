<template>
  <div class="profile-my-rankings-view">
    <!-- 页面头部 - 增强仪式感 -->
    <div class="rankings-header">
      <div class="header-ornament">
        <div class="ornament-line left"></div>
        <div class="header-emblem">
          <div class="emblem-inner">
            <span class="emblem-text">排行榜</span>
          </div>
        </div>
        <div class="ornament-line right"></div>
      </div>
      <h1 class="page-title">我的排行</h1>
      <p class="page-subtitle">记录您的阅读成就与荣耀时刻</p>
      <div class="title-underline"></div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <div class="loading-ornament">
        <div class="loading-rings">
          <div class="ring" v-for="i in 3" :key="i"></div>
        </div>
        <p class="loading-text">正在获取您的排行数据...</p>
      </div>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="error-container">
      <div class="error-ornament">
        <div class="error-symbol">!</div>
      </div>
      <h3 class="error-title">获取排行数据失败</h3>
      <p class="error-message">{{ error }}</p>
      <button @click="fetchMyRankings" class="retry-button">重新获取</button>
    </div>

    <!-- 排行内容 -->
    <div v-else class="rankings-content">
      <!-- 阅读页数之星 -->
      <div class="rank-card" @click="navigateToLeaderboard">
        <div class="card-header">
          <div class="rank-icon">
            <div class="icon-circle">
              <span class="icon-text">页</span>
            </div>
          </div>
          <div class="rank-title-area">
            <h3 class="rank-name">阅读页数之星</h3>
            <p class="rank-description">每一页都是成长的足迹</p>
          </div>
        </div>
        
        <div class="card-body">
          <div class="rank-display">
            <div class="rank-position-area">
              <div :class="['rank-badge', getRankBadgeClass(myRanks.pages?.rank)]">
                <span v-if="myRanks.pages?.rank" class="rank-number">{{ myRanks.pages.rank }}</span>
                <span v-else class="rank-unranked">-</span>
              </div>
              <div class="rank-label">
                <span v-if="myRanks.pages?.rank">第{{ myRanks.pages.rank }}名</span>
                <span v-else>未上榜</span>
              </div>
            </div>
            
            <div class="value-display">
              <div class="value-main">
                <span class="value-number">{{ myRanks.pages?.value !== null ? formatRankValue(myRanks.pages?.value) : '-' }}</span>
                <span class="value-unit">页</span>
              </div>
              <div class="value-label">累计阅读</div>
            </div>
          </div>
          
          <div class="card-decoration">
            <div class="decoration-pattern">
              <span class="pattern-dot" v-for="i in 7" :key="i"></span>
            </div>
          </div>
        </div>
        
        <div class="card-footer">
          <span class="view-more">查看完整榜单</span>
          <span class="arrow">→</span>
        </div>
      </div>

      <!-- 博览群书小能手 -->
      <div class="rank-card" @click="navigateToLeaderboard">
        <div class="card-header">
          <div class="rank-icon">
            <div class="icon-circle">
              <span class="icon-text">书</span>
            </div>
          </div>
          <div class="rank-title-area">
            <h3 class="rank-name">博览群书小能手</h3>
            <p class="rank-description">知识的广度决定视野的宽度</p>
          </div>
        </div>
        
        <div class="card-body">
          <div class="rank-display">
            <div class="rank-position-area">
              <div :class="['rank-badge', getRankBadgeClass(myRanks.books?.rank)]">
                <span v-if="myRanks.books?.rank" class="rank-number">{{ myRanks.books.rank }}</span>
                <span v-else class="rank-unranked">-</span>
              </div>
              <div class="rank-label">
                <span v-if="myRanks.books?.rank">第{{ myRanks.books.rank }}名</span>
                <span v-else>未上榜</span>
              </div>
            </div>
            
            <div class="value-display">
              <div class="value-main">
                <span class="value-number">{{ myRanks.books?.value !== null ? formatRankValue(myRanks.books?.value) : '-' }}</span>
                <span class="value-unit">本</span>
              </div>
              <div class="value-label">阅读书籍</div>
            </div>
          </div>
          
          <div class="card-decoration">
            <div class="decoration-pattern">
              <span class="pattern-dot" v-for="i in 7" :key="i"></span>
            </div>
          </div>
        </div>
        
        <div class="card-footer">
          <span class="view-more">查看完整榜单</span>
          <span class="arrow">→</span>
        </div>
      </div>

      <!-- 成就寄语 -->
      <div class="achievement-banner">
        <div class="banner-ornament">
          <div class="ornament-corner top-left"></div>
          <div class="ornament-corner top-right"></div>
          <div class="ornament-corner bottom-left"></div>
          <div class="ornament-corner bottom-right"></div>
        </div>
        <div class="banner-content">
          <h4 class="banner-title">{{ getAchievementTitle() }}</h4>
          <p class="banner-text">{{ getMotivationalText() }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { useRouter } from 'vue-router';
import api from '../../services/api';
import { useAuthStore } from '../../store/auth';
import { formatNumberSmart } from '../../utils/formatNumber';

const router = useRouter();
const authStore = useAuthStore();

const loading = ref(true);
const error = ref(null);
const myRanks = reactive({
  pages: null, 
  books: null,
});

const fetchMyRankings = async () => {
  if (!authStore.currentUser) return;
  loading.value = true;
  error.value = null;
  try {
    const response = await api.get('/leaderboards/my-stats-and-ranks');
    const data = response.data;
    
    console.log('My stats and ranks:', data);
    
    // Set pages rank data
    myRanks.pages = data.rank_pages ? { 
      rank: data.rank_pages, 
      value: data.total_pages_read_overall 
    } : { 
      rank: null, 
      value: data.total_pages_read_overall 
    };
    
    // Set books rank data  
    myRanks.books = data.rank_books ? { 
      rank: data.rank_books, 
      value: data.total_unique_books_read_overall 
    } : { 
      rank: null, 
      value: data.total_unique_books_read_overall 
    };
    
  } catch (err) {
    console.error("Error fetching my ranking data:", err);
    error.value = err.response?.data?.message || "无法加载您的排行数据";
  } finally {
    loading.value = false;
  }
};

const getRankBadgeClass = (rank) => {
  if (rank === null || rank === undefined) return 'rank-badge-unranked';
  if (rank === 1) return 'rank-badge-champion';
  if (rank === 2) return 'rank-badge-runner-up';
  if (rank === 3) return 'rank-badge-third';
  if (rank <= 10) return 'rank-badge-top-ten';
  return 'rank-badge-ranked';
};

const formatRankValue = (num) => {
  return formatNumberSmart(num, {
    precision: 1,
    useChineseUnits: false,
    showFullNumber: false
  });
};

const getAchievementTitle = () => {
  const hasTopRank = (myRanks.pages?.rank && myRanks.pages.rank <= 3) || 
                     (myRanks.books?.rank && myRanks.books.rank <= 3);
  const hasRank = myRanks.pages?.rank || myRanks.books?.rank;
  
  if (hasTopRank) return '荣耀成就';
  if (hasRank) return '阅读成就';
  return '开启征程';
};

const getMotivationalText = () => {
  const hasTopRank = (myRanks.pages?.rank && myRanks.pages.rank <= 3) || 
                     (myRanks.books?.rank && myRanks.books.rank <= 3);
  const hasRank = myRanks.pages?.rank || myRanks.books?.rank;
  
  if (hasTopRank) {
    return '您已站在阅读的巅峰，这份坚持与热爱值得所有人敬佩。继续保持这份初心，让阅读的光芒照亮更多人的心灵。';
  }
  
  if (hasRank) {
    return '您的阅读成就令人钦佩，每一本书都见证着您的成长。继续前行，更高的荣誉正在前方等待着您。';
  }
  
  return '每一次翻页都是新的开始，每一本书都是一段旅程。开启您的阅读征程，让知识的力量伴您前行。';
};

const navigateToLeaderboard = () => {
  router.push('/leaderboards');
};

onMounted(fetchMyRankings);
</script>

<style scoped>
.profile-my-rankings-view {
  padding: 0;
  max-width: 900px;
  margin: 0 auto;
}

/* 页面头部 - 增强仪式感 */
.rankings-header {
  text-align: center;
  margin-bottom: 80px;
  padding: 80px 0 60px 0;
  position: relative;
}

.header-ornament {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 48px;
  gap: 32px;
}

.ornament-line {
  width: 80px;
  height: 1px;
  position: relative;
  background: linear-gradient(90deg, transparent, #d0d0d0, transparent);
}

.ornament-line.left {
  background: linear-gradient(90deg, transparent, #d0d0d0);
}

.ornament-line.right {
  background: linear-gradient(90deg, #d0d0d0, transparent);
}

.header-emblem {
  position: relative;
  width: 80px;
  height: 80px;
  border: 2px solid #e0e0e0;
  border-radius: 50%;
  background: radial-gradient(circle, #fafafa 0%, #f5f5f5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.emblem-inner {
  width: 60px;
  height: 60px;
  border: 1px solid #f0f0f0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
}

.emblem-text {
  font-size: 14px;
  font-weight: 400;
  color: #666;
  letter-spacing: 1px;
}

.page-title {
  font-size: 42px;
  font-weight: 200;
  color: #111;
  margin: 0 0 20px 0;
  letter-spacing: 2px;
}

.page-subtitle {
  font-size: 18px;
  font-weight: 300;
  color: #666;
  margin: 0 0 32px 0;
  letter-spacing: 0.8px;
}

.title-underline {
  width: 160px;
  height: 1px;
  background: linear-gradient(90deg, transparent, #ccc, transparent);
  margin: 0 auto;
}

/* 加载状态 */
.loading-container {
  padding: 120px 40px;
  text-align: center;
}

.loading-ornament {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
}

.loading-rings {
  position: relative;
  width: 80px;
  height: 80px;
}

.ring {
  position: absolute;
  border: 2px solid transparent;
  border-top: 2px solid #ddd;
  border-radius: 50%;
  animation: spin 2s linear infinite;
}

.ring:nth-child(1) {
  width: 80px;
  height: 80px;
  animation-duration: 2s;
}

.ring:nth-child(2) {
  width: 60px;
  height: 60px;
  top: 10px;
  left: 10px;
  animation-duration: 1.5s;
  animation-direction: reverse;
}

.ring:nth-child(3) {
  width: 40px;
  height: 40px;
  top: 20px;
  left: 20px;
  animation-duration: 1s;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-text {
  font-size: 16px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.5px;
}

/* 错误状态 */
.error-container {
  padding: 120px 40px;
  text-align: center;
}

.error-ornament {
  margin-bottom: 32px;
}

.error-symbol {
  width: 80px;
  height: 80px;
  border: 2px solid #f0f0f0;
  border-radius: 50%;
  background: #fafafa;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 300;
  color: #999;
  margin: 0 auto;
}

.error-title {
  font-size: 24px;
  font-weight: 300;
  color: #333;
  margin: 0 0 16px 0;
  letter-spacing: 0.5px;
}

.error-message {
  font-size: 16px;
  font-weight: 300;
  color: #666;
  margin: 0 0 40px 0;
  letter-spacing: 0.3px;
}

.retry-button {
  padding: 16px 48px;
  background: #000;
  color: #fff;
  border: none;
  border-radius: 2px;
  font-size: 16px;
  font-weight: 300;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 1px;
}

.retry-button:hover {
  background: #333;
  transform: translateY(-2px);
}

/* 排行内容 */
.rankings-content {
  display: flex;
  flex-direction: column;
  gap: 48px;
}

/* 排行卡片 */
.rank-card {
  background: #ffffff;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  overflow: hidden;
  transition: all 0.4s ease;
  cursor: pointer;
  position: relative;
}

.rank-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #f0f0f0 0%, #d0d0d0 50%, #f0f0f0 100%);
}

.rank-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.12);
  border-color: #d0d0d0;
}

.rank-card:hover::before {
  background: linear-gradient(90deg, #e0e0e0 0%, #999 50%, #e0e0e0 100%);
}

/* 卡片头部 */
.card-header {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 40px 48px 32px 48px;
  border-bottom: 1px solid #f5f5f5;
}

.rank-icon {
  flex-shrink: 0;
}

.icon-circle {
  width: 64px;
  height: 64px;
  border: 2px solid #e8e8e8;
  border-radius: 50%;
  background: radial-gradient(circle, #fafafa 0%, #f0f0f0 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.rank-card:hover .icon-circle {
  border-color: #d0d0d0;
  background: radial-gradient(circle, #f5f5f5 0%, #e8e8e8 100%);
}

.icon-text {
  font-size: 20px;
  font-weight: 400;
  color: #666;
  letter-spacing: 1px;
}

.rank-title-area {
  flex: 1;
}

.rank-name {
  font-size: 24px;
  font-weight: 300;
  color: #222;
  margin: 0 0 8px 0;
  letter-spacing: 0.5px;
}

.rank-description {
  font-size: 15px;
  font-weight: 300;
  color: #888;
  margin: 0;
  letter-spacing: 0.3px;
  line-height: 1.5;
}

/* 卡片主体 */
.card-body {
  padding: 48px;
  position: relative;
}

.rank-display {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 48px;
  margin-bottom: 40px;
}

.rank-position-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.rank-badge {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 300;
  letter-spacing: 1px;
  transition: all 0.3s ease;
  position: relative;
}

.rank-badge-champion {
  background: radial-gradient(circle, #333 0%, #000 100%);
  color: #fff;
  border: 3px solid #666;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
}

.rank-badge-runner-up {
  background: radial-gradient(circle, #666 0%, #333 100%);
  color: #fff;
  border: 3px solid #888;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
}

.rank-badge-third {
  background: radial-gradient(circle, #999 0%, #666 100%);
  color: #fff;
  border: 3px solid #aaa;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

.rank-badge-top-ten {
  background: radial-gradient(circle, #f0f0f0 0%, #e0e0e0 100%);
  color: #333;
  border: 2px solid #d0d0d0;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.15);
}

.rank-badge-ranked {
  background: radial-gradient(circle, #f8f8f8 0%, #f0f0f0 100%);
  color: #666;
  border: 2px solid #e0e0e0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.rank-badge-unranked {
  background: radial-gradient(circle, #fafafa 0%, #f5f5f5 100%);
  color: #ccc;
  border: 2px solid #e8e8e8;
}

.rank-number {
  font-size: 32px;
  font-weight: 200;
  line-height: 1;
}

.rank-unranked {
  font-size: 32px;
  font-weight: 200;
  line-height: 1;
}

.rank-label {
  font-size: 14px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.5px;
  text-align: center;
}

.value-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.value-main {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.value-number {
  font-size: 56px;
  font-weight: 100;
  color: #111;
  line-height: 1;
  letter-spacing: -2px;
}

.value-unit {
  font-size: 20px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.5px;
}

.value-label {
  font-size: 14px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.5px;
}

/* 装饰图案 */
.card-decoration {
  position: absolute;
  top: 50%;
  right: 48px;
  transform: translateY(-50%);
}

.decoration-pattern {
  display: flex;
  flex-direction: column;
  gap: 8px;
  opacity: 0.3;
}

.pattern-dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #d0d0d0;
  animation: float 3s ease-in-out infinite;
}

.pattern-dot:nth-child(2) { animation-delay: 0.2s; }
.pattern-dot:nth-child(3) { animation-delay: 0.4s; }
.pattern-dot:nth-child(4) { animation-delay: 0.6s; }
.pattern-dot:nth-child(5) { animation-delay: 0.8s; }
.pattern-dot:nth-child(6) { animation-delay: 1s; }
.pattern-dot:nth-child(7) { animation-delay: 1.2s; }

@keyframes float {
  0%, 100% { opacity: 0.3; transform: translateY(0); }
  50% { opacity: 0.8; transform: translateY(-4px); }
}

/* 卡片底部 */
.card-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px 48px;
  background: linear-gradient(135deg, #fafafa 0%, #f5f5f5 100%);
  border-top: 1px solid #f0f0f0;
  transition: all 0.3s ease;
}

.rank-card:hover .card-footer {
  background: linear-gradient(135deg, #f5f5f5 0%, #f0f0f0 100%);
}

.view-more {
  font-size: 15px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.5px;
}

.arrow {
  font-size: 16px;
  color: #888;
  transition: transform 0.3s ease;
}

.rank-card:hover .arrow {
  transform: translateX(4px);
}

/* 成就横幅 */
.achievement-banner {
  margin-top: 32px;
  padding: 48px;
  background: linear-gradient(135deg, #fafafa 0%, #f8f8f8 100%);
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  position: relative;
  text-align: center;
}

.banner-ornament {
  position: absolute;
  inset: 16px;
  pointer-events: none;
}

.ornament-corner {
  position: absolute;
  width: 24px;
  height: 24px;
  border: 1px solid #e0e0e0;
}

.ornament-corner.top-left {
  top: 0;
  left: 0;
  border-right: none;
  border-bottom: none;
}

.ornament-corner.top-right {
  top: 0;
  right: 0;
  border-left: none;
  border-bottom: none;
}

.ornament-corner.bottom-left {
  bottom: 0;
  left: 0;
  border-right: none;
  border-top: none;
}

.ornament-corner.bottom-right {
  bottom: 0;
  right: 0;
  border-left: none;
  border-top: none;
}

.banner-content {
  position: relative;
  z-index: 1;
}

.banner-title {
  font-size: 20px;
  font-weight: 300;
  color: #333;
  margin: 0 0 16px 0;
  letter-spacing: 1px;
}

.banner-text {
  font-size: 16px;
  font-weight: 300;
  color: #666;
  margin: 0;
  letter-spacing: 0.3px;
  line-height: 1.8;
  max-width: 600px;
  margin: 0 auto;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .rankings-header {
    margin-bottom: 60px;
    padding: 60px 0 40px 0;
  }
  
  .header-ornament {
    gap: 24px;
    margin-bottom: 32px;
  }
  
  .ornament-line {
    width: 60px;
  }
  
  .header-emblem {
    width: 64px;
    height: 64px;
  }
  
  .emblem-inner {
    width: 48px;
    height: 48px;
  }
  
  .emblem-text {
    font-size: 12px;
  }
  
  .page-title {
    font-size: 32px;
    margin-bottom: 16px;
  }
  
  .page-subtitle {
    font-size: 16px;
    margin-bottom: 24px;
  }
  
  .rankings-content {
    gap: 32px;
  }
  
  .card-header {
    padding: 32px 32px 24px 32px;
    gap: 20px;
  }
  
  .icon-circle {
    width: 56px;
    height: 56px;
  }
  
  .icon-text {
    font-size: 18px;
  }
  
  .rank-name {
    font-size: 20px;
  }
  
  .rank-description {
    font-size: 14px;
  }
  
  .card-body {
    padding: 32px;
  }
  
  .rank-display {
    flex-direction: column;
    gap: 32px;
    text-align: center;
  }
  
  .rank-badge {
    width: 80px;
    height: 80px;
  }
  
  .rank-number,
  .rank-unranked {
    font-size: 24px;
  }
  
  .value-number {
    font-size: 42px;
  }
  
  .value-unit {
    font-size: 18px;
  }
  
  .card-decoration {
    position: static;
    transform: none;
    margin-top: 24px;
    display: flex;
    justify-content: center;
  }
  
  .decoration-pattern {
    flex-direction: row;
    gap: 12px;
  }
  
  .card-footer {
    padding: 20px 32px;
  }
  
  .achievement-banner {
    padding: 32px 24px;
  }
  
  .banner-title {
    font-size: 18px;
  }
  
  .banner-text {
    font-size: 15px;
  }
}

@media (max-width: 480px) {
  .rankings-header {
    padding: 40px 0 32px 0;
    margin-bottom: 40px;
  }
  
  .page-title {
    font-size: 28px;
  }
  
  .page-subtitle {
    font-size: 15px;
  }
  
  .rankings-content {
    gap: 24px;
  }
  
  .card-header {
    padding: 24px 20px 20px 20px;
    gap: 16px;
  }
  
  .icon-circle {
    width: 48px;
    height: 48px;
  }
  
  .icon-text {
    font-size: 16px;
  }
  
  .rank-name {
    font-size: 18px;
  }
  
  .rank-description {
    font-size: 13px;
  }
  
  .card-body {
    padding: 24px 20px;
  }
  
  .rank-badge {
    width: 72px;
    height: 72px;
  }
  
  .rank-number,
  .rank-unranked {
    font-size: 20px;
  }
  
  .value-number {
    font-size: 36px;
  }
  
  .value-unit {
    font-size: 16px;
  }
  
  .card-footer {
    padding: 16px 20px;
  }
  
  .view-more {
    font-size: 14px;
  }
  
  .achievement-banner {
    padding: 24px 20px;
  }
  
  .banner-title {
    font-size: 16px;
  }
  
  .banner-text {
    font-size: 14px;
  }
}
</style> 
<template>
  <div class="finished-books">
    <div class="header">
      <h1 class="title">已完读书籍</h1>
      <p class="subtitle">记录您的阅读成就</p>
        </div>

    <!-- 统计概览 -->
    <div v-if="finishedBooks.length > 0" class="stats-section">
      <div class="stats-grid">
        <div class="stat-item">
          <span class="stat-number">{{ finishedBooks.length }}</span>
          <span class="stat-label">已完读书籍</span>
        </div>
        <div class="stat-item">
          <span class="stat-number">{{ totalPages }}</span>
          <span class="stat-label">总阅读页数</span>
        </div>
        <div class="stat-item">
          <span class="stat-number">{{ totalReadingDays }}</span>
          <span class="stat-label">总阅读天数</span>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-section">
      <div v-for="i in 5" :key="i" class="skeleton"></div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="!loading && finishedBooks.length === 0" class="empty-section">
      <div class="empty-circle"></div>
      <h3 class="empty-title">您还没有完读任何书籍</h3>
      <p class="empty-subtitle">完成一本书的阅读，记录您的成就</p>
      <button @click="$router.push('/my-shelf')" class="empty-btn">
        去书架看看
      </button>
    </div>

    <!-- 视图切换 -->
    <div v-else class="view-controls">
      <div class="view-toggle">
        <button 
          :class="['toggle-btn', { active: viewMode === 'grid' }]"
          @click="viewMode = 'grid'"
        >
          网格视图
        </button>
        <button 
          :class="['toggle-btn', { active: viewMode === 'list' }]"
          @click="viewMode = 'list'"
        >
          列表视图
        </button>
      </div>
    </div>

    <!-- 书籍列表 - 网格视图 -->
    <div v-if="!loading && finishedBooks.length > 0 && viewMode === 'grid'" class="books-grid">
      <div 
        v-for="book in finishedBooks" 
        :key="book.book_id" 
        class="book-card"
      >
          <div class="book-cover">
          <img 
            v-if="book.cover_image_url && settings.showBookCovers"
              :src="book.cover_image_url"
            :alt="book.title"
              class="cover-image"
            />
          <div v-if="!settings.showBookCovers" class="cover-placeholder">
            <div class="placeholder-content">
              <span class="placeholder-icon">书</span>
              <span class="placeholder-title">{{ book.title.substring(0, 4) }}</span>
            </div>
          </div>
          <div class="finished-badge">已完读</div>
          </div>
          
          <div class="book-info">
            <h3 class="book-title">{{ book.title }}</h3>
            <p class="book-author">{{ book.author || '未知作者' }}</p>
            
            <div class="reading-stats">
            <div class="stat-row">
              <span class="stat-label">完成日期</span>
              <span class="stat-value">{{ formatDate(book.finished_at) }}</span>
              </div>
            <div class="stat-row">
              <span class="stat-label">阅读天数</span>
              <span class="stat-value">{{ book.total_actual_reading_days }} 天</span>
              </div>
            <div class="stat-row">
              <span class="stat-label">阅读页数</span>
              <span class="stat-value">{{ formatNumber(book.final_page_read) }} / {{ formatNumber(book.total_pages || 0) }} 页</span>
              </div>
            <div class="progress-container">
              <div class="progress-bar">
                <div 
                  class="progress-fill" 
                  :style="{ width: calculateProgress(book.final_page_read, book.total_pages) + '%' }"
                ></div>
              </div>
              <span class="progress-text">{{ calculateProgress(book.final_page_read, book.total_pages) }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 书籍列表 - 列表视图 -->
    <div v-if="!loading && finishedBooks.length > 0 && viewMode === 'list'" class="books-list">
      <div class="list-header">
        <div class="header-cell cover">封面</div>
        <div class="header-cell title">书名</div>
        <div class="header-cell author">作者</div>
        <div class="header-cell progress">阅读进度</div>
        <div class="header-cell days">阅读天数</div>
        <div class="header-cell date">完成日期</div>
        <div class="header-cell completion">完成度</div>
      </div>
      
      <div class="list-body">
        <div v-for="book in finishedBooks" :key="book.book_id" class="list-row">
          <div class="list-cell cover">
            <img 
              v-if="book.cover_image_url && settings.showBookCovers" 
              :src="book.cover_image_url" 
              :alt="book.title"
              class="list-cover-image"
            />
            <div v-else class="list-cover-placeholder">
              {{ settings.showBookCovers ? '书' : book.title.substring(0, 2) }}
            </div>
          </div>
          <div class="list-cell title">
            <span class="book-title-text">{{ book.title }}</span>
          </div>
          <div class="list-cell author">
            <span>{{ book.author || '未知作者' }}</span>
          </div>
          <div class="list-cell progress">
            <span>{{ formatNumber(book.final_page_read) }} / {{ formatNumber(book.total_pages || 0) }}</span>
          </div>
          <div class="list-cell days">
            <span>{{ book.total_actual_reading_days }} 天</span>
          </div>
          <div class="list-cell date">
            <span>{{ formatDate(book.finished_at) }}</span>
          </div>
          <div class="list-cell completion">
            <div class="completion-container">
              <div class="mini-progress">
                <div 
                  class="mini-progress-fill" 
                  :style="{ width: calculateProgress(book.final_page_read, book.total_pages) + '%' }"
                ></div>
              </div>
              <span class="completion-text">{{ calculateProgress(book.final_page_read, book.total_pages) }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { useSettings } from '../store/settings';
import { getFinishedBooks } from '../services/api';
import { formatNumberSmart } from '../utils/formatNumber';

const { settings } = useSettings();

const loading = ref(true);
const finishedBooks = ref([]);
const viewMode = ref('grid');

// 格式化数字显示
const formatNumber = (num) => {
  return formatNumberSmart(num, {
    precision: 1,
    useChineseUnits: false, // 使用英文单位 K, M, B
    showFullNumber: false
  });
};

// 计算统计数据
const totalPages = computed(() => {
  const total = finishedBooks.value.reduce((sum, book) => {
    return sum + (book.final_page_read || 0);
  }, 0);
  return formatNumber(total);
});

const totalReadingDays = computed(() => {
  const total = finishedBooks.value.reduce((sum, book) => {
    return sum + (book.total_actual_reading_days || 0);
  }, 0);
  return formatNumber(total);
});

const fetchFinishedBooks = async () => {
  loading.value = true;
  try {
    const response = await getFinishedBooks();
    finishedBooks.value = response.data;
  } catch (error) {
    ElMessage.error('获取已完读书籍失败');
    console.error('Error fetching finished books:', error);
  } finally {
    loading.value = false;
  }
};

const calculateProgress = (currentPage, totalPages) => {
  if (!totalPages || totalPages === 0) return 0;
  const progress = Math.round((currentPage || 0) / totalPages * 100);
  return Math.min(progress, 100);
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN');
};

onMounted(() => {
  fetchFinishedBooks();
});
</script>

<style scoped>
/* 列表视图重置和强化 */
.books-list * {
  box-sizing: border-box;
}

.books-list {
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  overflow: hidden;
  background: white;
  width: 100%;
  display: block !important;
}

.books-list > .list-header {
  display: grid !important;
  grid-template-columns: 80px 1fr 150px 120px 100px 120px 120px !important;
  gap: 16px !important;
  padding: 16px 20px !important;
  background: #fafafa !important;
  border-bottom: 1px solid #f0f0f0;
  align-items: center !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

.books-list > .list-header > .header-cell {
  font-size: 12px !important;
  font-weight: 400 !important;
  color: #666 !important;
  letter-spacing: 0.3px;
  display: flex !important;
  align-items: center !important;
}

.books-list > .list-body {
  display: flex !important;
  flex-direction: column !important;
  width: 100% !important;
}

.books-list > .list-body > .list-row {
  display: grid !important;
  grid-template-columns: 80px 1fr 150px 120px 100px 120px 120px !important;
  gap: 16px !important;
  padding: 16px 20px !important;
  border-bottom: 1px solid #f8f8f8;
  transition: all 0.2s ease;
  align-items: center !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

.books-list > .list-body > .list-row:last-child {
  border-bottom: none;
}

.books-list > .list-body > .list-row:hover {
  background: #fafafa;
}

.books-list .list-cell {
  display: flex !important;
  align-items: center !important;
  font-size: 13px;
  color: #333;
  font-weight: 300;
  letter-spacing: 0.3px;
  min-height: 60px;
  overflow: hidden;
  justify-content: flex-start;
}

.books-list .list-cell.cover {
  justify-content: center !important;
}

.books-list .list-cell.title {
  font-weight: 400;
  color: #222;
}

.books-list .list-cell.author {
  color: #666;
}

.books-list .book-title-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.books-list .list-cover-image {
  width: 40px;
  height: 55px;
  object-fit: cover;
  border-radius: 1px;
  flex-shrink: 0;
}

.books-list .list-cover-placeholder {
  width: 40px;
  height: 55px;
  background: linear-gradient(135deg, #f8f8f8 0%, #f0f0f0 100%);
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #999;
  font-weight: 300;
  flex-shrink: 0;
}

.books-list .completion-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 100%;
}

.books-list .mini-progress {
  width: 60px;
  height: 1px;
  background: #f0f0f0;
  border-radius: 0;
  overflow: hidden;
}

.books-list .mini-progress-fill {
  height: 100%;
  background: #333;
  transition: width 0.3s ease;
}

.books-list .completion-text {
  font-size: 10px;
  color: #888;
  font-weight: 300;
  letter-spacing: 0.3px;
}

.finished-books {
  max-width: 1200px;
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

/* 统计概览 */
.stats-section {
  margin-bottom: 60px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 32px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 24px;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  background: #fafafa;
}

.stat-number {
  font-size: 24px;
  font-weight: 300;
  color: #222;
  letter-spacing: 0.5px;
}

.stat-label {
  font-size: 12px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

/* 加载状态 */
.loading-section {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 40px 0;
}

.skeleton {
  height: 120px;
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
.empty-section {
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
  margin: 0 0 16px 0;
  font-size: 18px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.3px;
}

.empty-subtitle {
  margin: 0 0 32px 0;
  font-size: 14px;
  font-weight: 300;
  color: #999;
  letter-spacing: 0.3px;
}

.empty-btn {
  padding: 12px 32px;
  background: #333;
  color: white;
  border: none;
  border-radius: 1px;
  font-size: 14px;
  font-weight: 300;
  cursor: pointer;
  transition: all 0.2s ease;
  letter-spacing: 0.3px;
}

.empty-btn:hover {
  background: #555;
}

/* 视图控制 */
.view-controls {
  margin-bottom: 40px;
  display: flex;
  justify-content: flex-end;
}

.view-toggle {
  display: flex;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  overflow: hidden;
}

.toggle-btn {
  padding: 10px 20px;
  background: white;
  border: none;
  font-size: 13px;
  color: #666;
  cursor: pointer;
  transition: all 0.2s ease;
  border-right: 1px solid #e8e8e8;
}

.toggle-btn:last-child {
  border-right: none;
}

.toggle-btn:hover {
  background: #f0f0f0;
  color: #333;
}

.toggle-btn.active {
  background: #333;
  color: white;
}

/* 网格视图 */
.books-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 32px;
}

.book-card {
  display: flex;
  gap: 20px;
  padding: 24px;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  background: white;
  transition: all 0.2s ease;
}

.book-card:hover {
  transform: translateY(-1px);
  border-color: #e8e8e8;
}

.book-cover {
  flex-shrink: 0;
  width: 80px;
  height: 110px;
  position: relative;
}

.cover-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 1px;
}

/* 封面占位符样式 */
.cover-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f8f8f8 0%, #f0f0f0 100%);
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  position: relative;
  overflow: hidden;
}

.cover-placeholder::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.1) 50%, transparent 70%);
  animation: shimmer 3s infinite;
}

@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

.placeholder-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  z-index: 1;
}

.placeholder-icon {
  font-size: 20px;
  color: #ccc;
  font-weight: 300;
  letter-spacing: 0.3px;
}

.placeholder-title {
  font-size: 12px;
  color: #999;
  font-weight: 300;
  letter-spacing: 0.5px;
  text-align: center;
  line-height: 1.2;
  max-width: 60px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.finished-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #333;
  color: white;
  font-size: 10px;
  font-weight: 300;
  padding: 2px 6px;
  border-radius: 1px;
  letter-spacing: 0.3px;
}

.book-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.book-title {
  margin: 0;
  font-size: 16px;
  font-weight: 400;
  color: #222;
  line-height: 1.4;
  letter-spacing: 0.3px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.book-author {
  margin: 0;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

.reading-stats {
  margin-top: auto;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 12px;
}

.stat-row .stat-label {
  color: #888;
  font-weight: 300;
  letter-spacing: 0.3px;
}

.stat-row .stat-value {
  color: #333;
  font-weight: 300;
  letter-spacing: 0.3px;
}

.progress-container {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.progress-bar {
  flex: 1;
  height: 1px;
  background: #f0f0f0;
  border-radius: 0;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #333;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 11px;
  color: #888;
  font-weight: 300;
  letter-spacing: 0.3px;
  min-width: 32px;
  text-align: right;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .finished-books {
    padding: 120px 32px 80px 32px;
  }
  
  .books-grid {
    grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
    gap: 24px;
  }
  
  .stats-grid {
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 24px;
  }
}

@media (max-width: 768px) {
  .finished-books {
    padding: 100px 24px 60px 24px;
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
  
  .stats-section {
    margin-bottom: 40px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .stat-item {
    padding: 24px 20px;
  }
  
  .books-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  
  .book-card {
    padding: 20px;
    gap: 16px;
  }
  
  .view-controls {
    justify-content: center;
    margin-bottom: 32px;
  }
  
  .books-list {
    overflow-x: auto;
  }
  
  .books-list > .list-header,
  .books-list > .list-body > .list-row {
    min-width: 800px;
  }
}

@media (max-width: 480px) {
  .finished-books {
    padding: 80px 16px 40px 16px;
  }
  
  .header {
    margin-bottom: 40px;
  }
  
  .title {
    font-size: 20px;
  }
  
  .book-card {
    flex-direction: column;
    padding: 16px;
    gap: 12px;
  }
  
  .book-cover {
    width: 100%;
    height: 140px;
    align-self: center;
    max-width: 100px;
  }
  
  .stat-item {
    padding: 20px 16px;
  }
  
  .stat-number {
    font-size: 24px;
  }
}
</style> 
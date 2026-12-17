<template>
  <div class="history">
    <div class="history-header">
      <h1 class="page-title">阅读历史</h1>
      <p class="page-subtitle">记录您的阅读足迹</p>
    </div>

    <!-- 统计概览区域 -->
    <div class="stats-section">
      <div class="stats-grid" v-loading="loadingStats">
        <div class="stat-item">
          <span class="stat-number">{{ formatStatNumber(statsData.total_unique_books_read_overall || 0) }}</span>
          <span class="stat-label">总阅读书籍</span>
        </div>
        <div class="stat-item">
          <span class="stat-number">{{ formatStatNumber(statsData.total_pages_read_overall || 0) }}</span>
          <span class="stat-label">总阅读页数</span>
        </div>
        <div class="stat-item">
          <span class="stat-number">{{ formatStatNumber(statsData.total_reading_days_overall || 0) }}</span>
          <span class="stat-label">阅读天数</span>
        </div>
      </div>
    </div>

    <!-- 筛选和排序区域 -->
    <div class="filter-section">
      <div class="filter-row">
        <div class="search-container">
          <input
            v-model="searchKeyword"
            placeholder="搜索书名或作者"
            class="search-input"
            @input="handleSearch"
          />
        </div>
        <div class="sort-container">
          <select v-model="sortBy" class="sort-select" @change="handleSort">
            <option value="date">按时间排序</option>
            <option value="title">按书名排序</option>
            <option value="pages">按页数排序</option>
          </select>
        </div>
        <div class="view-toggle">
          <button 
            :class="['toggle-btn', { active: viewMode === 'timeline' }]"
              @click="viewMode = 'timeline'"
          >
              时间轴
          </button>
          <button 
            :class="['toggle-btn', { active: viewMode === 'grid' }]"
              @click="viewMode = 'grid'"
          >
              网格
          </button>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loadingRecords" class="loading-section">
      <div v-for="i in 5" :key="i" class="skeleton"></div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="!filteredRecords.length" class="empty-section">
      <div class="empty-circle"></div>
      <p class="empty-title">{{ searchKeyword ? '没有找到匹配的阅读记录' : '您还没有阅读记录' }}</p>
      <p class="empty-subtitle">{{ searchKeyword ? '尝试调整搜索条件' : '快去添加您的第一本书吧' }}</p>
    </div>

    <!-- 时间轴视图 -->
    <div v-else-if="viewMode === 'timeline'" class="timeline-view">
      <div class="timeline-list">
        <div
          v-for="record in paginatedRecords"
          :key="record.id"
          class="timeline-item"
        >
          <div class="timeline-date">{{ formatDate(record.date_recorded) }}</div>
          <div class="timeline-content">
            <div class="record-cover">
              <img 
                v-if="record.cover_image_url" 
                :src="record.cover_image_url" 
                :alt="record.book_title"
                class="cover-image"
                @error="handleImageError"
              />
              <div v-else class="cover-placeholder">
                <span class="placeholder-icon">书</span>
              </div>
            </div>
            <div class="record-info">
              <h3 class="book-title">{{ record.book_title }}</h3>
              <p class="book-author">{{ record.book_author || '未知作者' }}</p>
              <div class="record-meta">
                <span class="time-ago">{{ formatTimeAgo(record.date_recorded) }}</span>
              </div>
            </div>
            <div v-if="record.pages_read" class="pages-display">
              <span class="pages-number">{{ record.pages_read }}</span>
              <span class="pages-unit">页</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 网格视图 -->
    <div v-else class="grid-view">
      <div class="records-grid">
        <div 
          v-for="record in paginatedRecords" 
          :key="record.id" 
          class="record-card"
        >
          <div class="card-cover">
            <img 
              v-if="record.cover_image_url" 
              :src="record.cover_image_url" 
              :alt="record.book_title"
              class="cover-image"
              @error="handleImageError"
            />
            <div v-else class="cover-placeholder">
              <span class="placeholder-icon">书</span>
            </div>
          </div>
          <div class="card-content">
            <div class="card-info">
              <h3 class="book-title">{{ record.book_title }}</h3>
              <p class="book-author">{{ record.book_author || '未知作者' }}</p>
              <div class="card-meta">
                <div class="meta-item">
                  <span class="meta-label">日期</span>
                  <span class="meta-value">{{ formatDate(record.date_recorded) }}</span>
                </div>
              </div>
            </div>
            <div v-if="record.pages_read !== null && record.pages_read !== undefined" class="card-pages">
              <span class="pages-number">{{ record.pages_read }}</span>
              <span class="pages-unit">页</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <div v-if="filteredRecords.length > 0" class="pagination-section">
      <div class="pagination-info">
        共 {{ filteredRecords.length }} 条记录，每页显示 {{ pageSize }} 条
      </div>
      <div class="pagination-controls">
        <button 
          :disabled="currentPage === 1" 
          @click="handleCurrentChange(currentPage - 1)"
          class="pagination-btn"
        >
          上一页
        </button>
        <span class="pagination-current">{{ currentPage }} / {{ totalPages }}</span>
        <button 
          :disabled="currentPage === totalPages" 
          @click="handleCurrentChange(currentPage + 1)"
          class="pagination-btn"
        >
          下一页
        </button>
      </div>
      <div class="page-size-selector">
        <select v-model="pageSize" @change="handleSizeChange" class="page-size-select">
          <option :value="12">12 条/页</option>
          <option :value="24">24 条/页</option>
          <option :value="48">48 条/页</option>
          <option :value="96">96 条/页</option>
        </select>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import api from '../../services/api';
import { ElMessage } from 'element-plus';
import { 
  Calendar, 
  Memo, 
  PictureRounded, 
  Loading, 
  Reading, 
  Document, 
  Search,
  Clock,
  Grid
} from '@element-plus/icons-vue';
import { formatNumberSmart } from '../../utils/formatNumber';

// 数据状态
const records = ref([]);
const loadingRecords = ref(true);
const defaultBookCover = ref('/default-book-cover.svg');

// 统计数据状态
const statsData = ref({
  total_pages_read_overall: 0,
  total_unique_books_read_overall: 0,
  total_reading_days_overall: 0
});
const loadingStats = ref(true);

// 筛选和排序状态
const searchKeyword = ref('');
const sortBy = ref('date');
const viewMode = ref('timeline');

// 分页状态
const currentPage = ref(1);
const pageSize = ref(12);

// 获取统计数据
const fetchMyStats = async () => {
  loadingStats.value = true;
  try {
    const response = await api.get('/leaderboards/my-stats-and-ranks');
    statsData.value = response.data;
    console.log("My stats data:", statsData.value);
  } catch (err) {
    console.error("Error fetching my stats:", err);
    ElMessage.error(err.response?.data?.message || '获取统计数据失败');
  } finally {
    loadingStats.value = false;
  }
};

// 获取阅读记录
const fetchMyRecords = async () => {
  loadingRecords.value = true;
  try {
    const response = await api.get('/records');
    records.value = response.data;
    console.log("My reading records:", records.value);
  } catch (err) {
    console.error("Error fetching my reading records:", err);
    ElMessage.error(err.response?.data?.message || '获取阅读记录失败');
  } finally {
    loadingRecords.value = false;
  }
};

// 筛选和排序的记录
const filteredRecords = computed(() => {
  let filtered = [...records.value];

  // 搜索筛选
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    filtered = filtered.filter(record => 
      record.book_title.toLowerCase().includes(keyword) ||
      (record.book_author && record.book_author.toLowerCase().includes(keyword))
    );
  }

  // 排序
  filtered.sort((a, b) => {
    switch (sortBy.value) {
      case 'date':
        return new Date(b.date_recorded) - new Date(a.date_recorded);
      case 'title':
        return a.book_title.localeCompare(b.book_title);
      case 'pages':
        return (b.pages_read || 0) - (a.pages_read || 0);
      default:
        return 0;
    }
  });

  return filtered;
});

// 分页的记录
const paginatedRecords = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return filteredRecords.value.slice(start, end);
});

// 计算总页数
const totalPages = computed(() => {
  return Math.ceil(filteredRecords.value.length / pageSize.value);
});

// 事件处理
const handleSearch = () => {
  currentPage.value = 1;
};

const handleSort = () => {
  currentPage.value = 1;
};

const handleSizeChange = (val) => {
  pageSize.value = val;
  currentPage.value = 1;
};

const handleCurrentChange = (val) => {
  currentPage.value = val;
};

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '未知日期';
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
};

// 格式化相对时间
const formatTimeAgo = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 1) return '昨天';
  if (diffDays < 7) return `${diffDays}天前`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}周前`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}个月前`;
  return `${Math.floor(diffDays / 365)}年前`;
};

// 格式化统计数据
const formatStatNumber = (num) => {
  return formatNumberSmart(num, {
    precision: 1,
    useChineseUnits: false, // 使用英文单位 K, M, B
    showFullNumber: false
  });
};

// 监听筛选变化，重置分页
watch([searchKeyword, sortBy], () => {
  currentPage.value = 1;
});

onMounted(() => {
  fetchMyStats();
  fetchMyRecords();
});
</script>

<style scoped>
.history {
  padding: 0;
}

/* 页面标题 */
.history-header {
  margin-bottom: 40px;
}

.page-title {
  font-size: 24px;
  font-weight: 500;
  color: #222;
  margin: 0 0 8px 0;
  letter-spacing: 0.3px;
}

.page-subtitle {
  font-size: 14px;
  font-weight: 300;
  color: #666;
  margin: 0;
  letter-spacing: 0.3px;
}

/* 统计概览样式 */
.stats-section {
  margin-bottom: 40px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 24px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px 16px;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  background: #fafafa;
}

.stat-number {
  font-size: 28px;
  font-weight: 300;
  color: #222;
  line-height: 1;
}

.stat-label {
  font-size: 12px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

/* 筛选区域样式 */
.filter-section {
  margin-bottom: 32px;
  padding: 20px;
  background: #f8f8f8;
  border-radius: 1px;
}

.filter-row {
  display: flex;
  gap: 16px;
  align-items: center;
}

.search-container {
  flex: 2;
}

.search-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  font-size: 14px;
  background: white;
  transition: border-color 0.2s ease;
}

.search-input:focus {
  outline: none;
  border-color: #d0d0d0;
}

.sort-container {
  flex: 1;
}

.sort-select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  font-size: 14px;
  background: white;
  cursor: pointer;
}

.view-toggle {
  display: flex;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  overflow: hidden;
}

.toggle-btn {
  padding: 10px 16px;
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

/* 加载状态 */
.loading-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px 0;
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
.empty-section {
  padding: 60px 24px;
  text-align: center;
}

.empty-circle {
  width: 1px;
  height: 1px;
  border-radius: 50%;
  background: #e8e8e8;
  margin: 0 auto 24px;
  position: relative;
}

.empty-circle::before {
  content: '';
  position: absolute;
  top: -20px;
  left: -20px;
  width: 40px;
  height: 40px;
  border: 1px solid #f0f0f0;
  border-radius: 50%;
}

.empty-title {
  font-size: 16px;
  font-weight: 400;
  color: #333;
  margin: 0 0 8px 0;
  letter-spacing: 0.3px;
}

.empty-subtitle {
  font-size: 14px;
  font-weight: 300;
  color: #666;
  margin: 0;
  letter-spacing: 0.3px;
}

/* 时间轴视图样式 */
.timeline-view {
  margin-top: 24px;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.timeline-item {
  position: relative;
  padding-left: 120px;
  border-left: 1px solid #f0f0f0;
  padding-bottom: 32px;
}

.timeline-item:last-child {
  border-left: none;
}

.timeline-date {
  position: absolute;
  left: -120px;
  top: 0;
  width: 100px;
  font-size: 12px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
  text-align: right;
}

.timeline-content {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  background: white;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  padding: 24px;
  transition: all 0.2s ease;
}

.timeline-content:hover {
  transform: translateY(-1px);
  border-color: #e8e8e8;
}

.record-cover {
  width: 60px;
  height: 80px;
  flex-shrink: 0;
  background: #f8f8f8;
  border-radius: 1px;
  overflow: hidden;
}

.record-cover .cover-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.record-cover .cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0f0f0;
  color: #999;
  font-size: 12px;
  font-weight: 300;
}

.record-info {
  flex: 1;
  min-width: 0;
}

.record-info .book-title {
  font-size: 16px;
  font-weight: 400;
  color: #222;
  margin: 0 0 8px 0;
  line-height: 1.4;
  letter-spacing: 0.3px;
}

.record-info .book-author {
  font-size: 14px;
  font-weight: 300;
  color: #666;
  margin: 0 0 12px 0;
  letter-spacing: 0.3px;
}

.record-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.time-ago {
  font-size: 12px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
}

/* 页数显示样式 - 时间轴视图 */
.pages-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 80px;
  padding: 16px 20px;
  background: #f8f8f8;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
}

.pages-display .pages-number {
  font-size: 32px;
  font-weight: 300;
  color: #222;
  letter-spacing: -0.5px;
  line-height: 1;
  margin-bottom: 4px;
}

.pages-display .pages-unit {
  font-size: 12px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
}

/* 网格视图样式 */
.grid-view {
  margin-top: 24px;
}

.records-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
}

.record-card {
  background: white;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  overflow: hidden;
  transition: all 0.2s ease;
}

.record-card:hover {
  transform: translateY(-1px);
  border-color: #e8e8e8;
}

.card-cover {
  width: 100%;
  padding-top: 133.33%; /* 3:4 比例 */
  position: relative;
  background: #f8f8f8;
}

.card-cover .cover-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-cover .cover-placeholder {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0f0f0;
  color: #999;
}

.card-content {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  gap: 16px;
}

.card-info {
  flex: 1;
  min-width: 0;
}

.card-info .book-title {
  font-size: 14px;
  font-weight: 400;
  color: #222;
  margin: 0 0 4px 0;
  line-height: 1.4;
  letter-spacing: 0.3px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;  
  overflow: hidden;
}

.card-info .book-author {
  font-size: 13px;
  font-weight: 300;
  color: #666;
  margin: 0 0 12px 0;
  letter-spacing: 0.3px;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.meta-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.meta-label {
  font-size: 11px;
  font-weight: 300;
  color: #aaa;
  letter-spacing: 0.3px;
}

.meta-value {
  font-size: 11px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
}

/* 页数显示样式 - 网格视图 */
.card-pages {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 60px;
  padding: 12px 16px;
  background: #f8f8f8;
  border-radius: 6px;
  border: 1px solid #f0f0f0;
  flex-shrink: 0;
}

.card-pages .pages-number {
  font-size: 24px;
  font-weight: 300;
  color: #222;
  letter-spacing: -0.5px;
  line-height: 1;
  margin-bottom: 2px;
}

.card-pages .pages-unit {
  font-size: 10px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
}

/* 分页样式 */
.pagination-section {
  margin-top: 40px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
  border-top: 1px solid #f8f8f8;
}

.pagination-info {
  font-size: 12px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 16px;
}

.pagination-btn {
  padding: 8px 16px;
  background: white;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  font-size: 13px;
  color: #666;
  cursor: pointer;
  transition: all 0.2s ease;
}

.pagination-btn:hover:not(:disabled) {
  background: #f0f0f0;
  color: #333;
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-current {
  font-size: 13px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.3px;
}

.page-size-selector {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-size-select {
  padding: 8px 12px;
  background: white;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  font-size: 12px;
  color: #666;
  cursor: pointer;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .stats-grid {
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 20px;
  }
  
  .records-grid {
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 20px;
  }
}

@media (max-width: 768px) {
  .history {
    padding: 120px 24px 80px 24px;
  }
  
  .history-header {
    margin-bottom: 60px;
  }
  
  .page-title {
    font-size: 24px;
  }
  
  .page-subtitle {
    font-size: 14px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .filter-section {
    margin-bottom: 40px;
  }
  
  .filter-row {
    flex-direction: column;
    gap: 16px;
  }
  
  .search-container,
  .sort-container,
  .view-toggle {
    width: 100%;
  }
  
  .search-input,
  .sort-select {
    width: 100%;
  }
  
  /* 时间轴视图移动端 */
  .timeline-item {
    padding-left: 0;
    border-left: none;
    border-bottom: 1px solid #f0f0f0;
    padding-bottom: 24px;
  }
  
  .timeline-date {
    position: static;
    width: auto;
    text-align: left;
    margin-bottom: 12px;
    font-size: 11px;
  }
  
  .timeline-content {
    flex-direction: column;
    gap: 16px;
    padding: 20px;
  }
  
  .record-cover {
    width: 50px;
    height: 67px;
    align-self: flex-start;
  }
  
  .pages-display {
    align-self: flex-end;
    min-width: 70px;
    padding: 12px 16px;
  }
  
  .pages-display .pages-number {
    font-size: 28px;
  }
  
  /* 网格视图移动端 */
  .records-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .card-content {
    padding: 16px;
    gap: 12px;
  }
  
  .card-pages {
    min-width: 50px;
    padding: 10px 12px;
  }
  
  .card-pages .pages-number {
    font-size: 20px;
  }
  
  .card-pages .pages-unit {
    font-size: 9px;
  }
  
  .pagination-section {
    flex-direction: column;
    gap: 16px;
    align-items: center;
  }
  
  .pagination-controls {
    order: 1;
  }
  
  .pagination-info {
    order: 2;
    font-size: 12px;
  }
  
  .page-size-selector {
    order: 3;
  }
}

@media (max-width: 480px) {
  .history {
    padding: 100px 16px 60px 16px;
  }
  
  .history-header {
    margin-bottom: 40px;
  }
  
  .page-title {
    font-size: 20px;
  }
  
  .stats-section {
    margin-bottom: 32px;
  }
  
  .filter-section {
    margin-bottom: 32px;
  }
  
  .filter-row {
    gap: 12px;
  }
  
  /* 时间轴视图小屏 */
  .timeline-list {
    gap: 20px;
  }
  
  .timeline-item {
    padding-bottom: 20px;
  }
  
  .timeline-content {
    padding: 16px;
    gap: 12px;
  }
  
  .record-cover {
    width: 40px;
    height: 53px;
  }
  
  .record-info .book-title {
    font-size: 14px;
    margin-bottom: 6px;
  }
  
  .record-info .book-author {
    font-size: 12px;
    margin-bottom: 8px;
  }
  
  .pages-display {
    min-width: 60px;
    padding: 10px 12px;
  }
  
  .pages-display .pages-number {
    font-size: 24px;
  }
  
  .pages-display .pages-unit {
    font-size: 10px;
  }
  
  /* 网格视图小屏 */
  .records-grid {
    gap: 12px;
  }
  
  .card-content {
    padding: 12px;
    gap: 10px;
  }
  
  .card-info .book-title {
    font-size: 13px;
  }
  
  .card-info .book-author {
    font-size: 12px;
    margin-bottom: 8px;
  }
  
  .card-pages {
    min-width: 45px;
    padding: 8px 10px;
  }
  
  .card-pages .pages-number {
    font-size: 18px;
  }
  
  .card-pages .pages-unit {
    font-size: 8px;
  }
  
  .meta-label,
  .meta-value {
    font-size: 10px;
  }
  
  .time-ago {
    font-size: 11px;
  }
}
</style> 
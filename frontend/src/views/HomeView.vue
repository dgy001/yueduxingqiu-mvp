<template>
  <div class="home">
    <!-- 宠物初始化全屏覆盖 -->
    <div v-if="showPetInitializationModal" class="pet-initialization-overlay">
      <PetInitialization @pet-initialized="handlePetInitialized" />
    </div>

    <!-- 主要内容区 -->
    <div class="main-content">
      <!-- 欢迎区域 - 极简仪式感 -->
      <div class="welcome-section">
        <div class="welcome-container">
          <h1 class="welcome-title">{{ getGreeting() }}</h1>
          <div class="welcome-divider"></div>
          <p class="welcome-subtitle">{{ getMotivationalText() }}</p>
        </div>
      </div>

      <!-- 今日阅读状态 - 极简数据展示 -->
      <div v-if="todayStats" class="today-stats">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-number">{{ formatStatNumber(todayStats.pages) }}</div>
            <div class="stat-label">今日页数</div>
          </div>
          <div class="stat-separator"></div>
          <div class="stat-card">
            <div class="stat-number">{{ formatStatNumber(todayStats.checkins) }}</div>
            <div class="stat-label">今日打卡</div>
          </div>
          <div class="stat-separator"></div>
          <div class="stat-card">
            <div class="stat-number">{{ formatStatNumber(todayStats.totalPages) }}</div>
            <div class="stat-label">总页数</div>
          </div>
          <div class="stat-separator"></div>
          <div class="stat-card">
            <div class="stat-number">{{ books.length }}</div>
            <div class="stat-label">在读书籍</div>
          </div>
        </div>
      </div>

      <!-- 快速操作 - 极简卡片 -->
      <div class="quick-actions">
        <div @click="showAddBook = true" class="action-card primary">
          <div class="action-content">
            <div class="action-symbol">+</div>
            <div class="action-text">
              <span class="action-title">添加新书</span>
              <span class="action-desc">记录新的阅读进度</span>
            </div>
          </div>
        </div>
        
        <div @click="$router.push('/shelf')" class="action-card secondary">
          <div class="action-content">
            <div class="action-symbol">书</div>
            <div class="action-text">
              <span class="action-title">我的书架</span>
              <span class="action-desc">查看阅读记录</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 继续阅读区域 - 极简书籍展示 -->
      <div v-if="books.length" class="continue-reading">
        <div class="section-header">
          <h2 class="section-title">记录进度</h2>
          <div class="section-line"></div>
        </div>
        
        <div class="reading-grid">
          <div 
            v-for="book in books.slice(0, 3)" 
            :key="book.user_book_status_id"
            @click="checkIn(book)"
            class="reading-card"
          >
            <div class="book-visual">
              <div class="book-cover">
                <img 
                  v-if="book.cover_image_url && settings.showBookCovers"
                  :src="book.cover_image_url"
                  :alt="book.title"
                  class="cover-image"
                  @error="handleImageError"
                />
                <div v-else class="cover-placeholder">
                  <span class="placeholder-text">{{ book.title.substring(0, 2) }}</span>
                </div>
              </div>
            </div>
            
            <div class="book-info">
              <h3 class="book-title">{{ book.title }}</h3>
              <p class="book-author">{{ book.author || '未知作者' }}</p>
              
              <div class="progress-container">
                <div class="progress-bar">
                  <div 
                    class="progress-fill" 
                    :style="{ width: getProgress(book) + '%' }"
                  ></div>
                </div>
                <div class="progress-info">
                  <span class="progress-current">{{ book.current_page || 0 }}</span>
                  <span class="progress-separator">/</span>
                  <span class="progress-total">{{ book.total_pages || '?' }}</span>
                </div>
              </div>
              
              <div class="interaction-hint">
                <span class="hint-text">点击记录进度</span>
              </div>
            </div>
          </div>
        </div>
        
        <div v-if="books.length > 3" class="view-more">
          <button @click="$router.push('/shelf')" class="view-more-btn">
            查看全部 {{ books.length }} 本书
          </button>
        </div>
      </div>

      <!-- 空状态 - 极简引导 -->
      <div v-else-if="!loading" class="empty-state">
        <div class="empty-visual">
          <div class="empty-symbol">○</div>
        </div>
        <div class="empty-content">
          <h2 class="empty-title">开始记录您的阅读</h2>
          <p class="empty-description">
            记录每一本书的阅读进度<br>
            添加第一本书，开始您的阅读记录
          </p>
          <button @click="showAddBook = true" class="start-btn">
            开始记录
          </button>
        </div>
      </div>
    </div>

    <!-- 添加书籍弹窗 -->
    <el-dialog v-model="showAddBook" width="500px" :show-close="false">
      <IsbnLookupForm @book-added-to-shelf="onBookAdded" />
    </el-dialog>

    <!-- 打卡弹窗 -->
    <el-dialog v-model="showCheckIn" width="420px" :show-close="false">
      <div v-if="selectedBook" class="checkin-dialog">
        <div class="checkin-header">
          <h3 class="checkin-title">{{ selectedBook.title }}</h3>
          <p class="checkin-subtitle">记录阅读进度</p>
        </div>
        
        <!-- 极简进度条 -->
        <div class="progress-container">
          <div class="progress-bar">
            <div 
              class="progress-fill" 
              :style="{ width: getProgress(selectedBook) + '%' }"
            ></div>
          </div>
          <div class="progress-info">
            <span class="progress-current">{{ selectedBook.current_page || 0 }}</span>
            <span class="progress-separator">/</span>
            <span class="progress-total">{{ selectedBook.total_pages || '?' }}</span>
          </div>
        </div>
        
        <div class="input-section">
          <label class="input-label">当前阅读至第几页</label>
          <div class="page-input-container">
            <el-input-number 
              v-model="currentPage" 
              :min="selectedBook.current_page || 0" 
              :max="selectedBook.total_pages"
              :controls="false"
              class="page-input"
              placeholder="输入页数"
            />
            <span class="input-suffix">页</span>
          </div>
          <div class="pages-hint">
            本次阅读 <strong>{{ calculatedPages }}</strong> 页
          </div>
        </div>
        
        <div class="checkin-actions">
          <button @click="showCheckIn = false" class="btn-cancel">取消</button>
          <button 
            @click="submitCheckIn"
            :disabled="checking || currentPage <= (selectedBook.current_page || 0)"
            class="btn-confirm"
          >
            {{ checking ? '提交中...' : '确认打卡' }}
          </button>
          <button 
            v-if="currentPage >= selectedBook.total_pages"
            @click="finishBook"
            :disabled="finishing"
            class="btn-finish"
          >
            {{ finishing ? '完成中...' : '标记完读' }}
          </button>
        </div>
      </div>
    </el-dialog>

    <!-- 完读确认弹窗 -->
    <FinishBookDialog 
      :visible="showFinishDialog"
      :book="selectedBook"
      :confirming="finishing"
      @confirm="handleFinishConfirm" 
      @cancel="handleFinishCancel" 
    />

    <!-- 阅读总结弹窗 -->
    <ReadingSummaryModal
      :visible="summaryModalVisible"
      :summaryData="readingSummaryData"
      @close="summaryModalVisible = false"
      @share="handleShareAchievement"
      @view-finished="goToFinishedBooks"
      @start-new="handleStartNewBook"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import api from '../services/api';
import { useAuthStore } from '../store/auth';
import { ElMessage, ElMessageBox } from 'element-plus';
import IsbnLookupForm from '../components/IsbnLookupForm.vue';
import PetInitialization from '../components/PetInitialization.vue';
import { useSettings } from '../store/settings';
import FinishBookDialog from '../components/FinishBookDialog.vue';
import ReadingSummaryModal from '../components/ReadingSummaryModal.vue';
import { formatNumberSmart } from '../utils/formatNumber';

const router = useRouter();
const authStore = useAuthStore();
const { settings } = useSettings();

// 状态
const loading = ref(true);
const books = ref([]);
const showAddBook = ref(false);
const showCheckIn = ref(false);
const selectedBook = ref(null);
const currentPage = ref(0);
const checking = ref(false);
const finishing = ref(false);
const todayStats = ref({ pages: 0, checkins: 0 });

// 宠物系统状态
const userPet = ref(null);
const loadingPet = ref(true);
const showPetInitializationModal = ref(false);
const petInitializationAttempted = ref(false);

// 完读确认弹窗状态
const showFinishDialog = ref(false);

// 阅读总结弹窗状态
const summaryModalVisible = ref(false);
const readingSummaryData = ref(null);

// 计算本次阅读页数
const calculatedPages = computed(() => {
  if (!currentPage.value || !selectedBook.value) {
    return 0;
  }
  const currentProgress = selectedBook.value.current_page || 0;
  const newProgress = currentPage.value;
  return Math.max(0, newProgress - currentProgress);
});

// 获取问候语
const getGreeting = () => {
  const hour = new Date().getHours();
  const username = authStore.currentUser?.username || '读者';
  
  if (hour < 6) return `深夜好，${username}`;
  if (hour < 12) return `早上好，${username}`;
  if (hour < 18) return `下午好，${username}`;
  return `晚上好，${username}`;
};

// 获取激励文字
const getMotivationalText = () => {
  const texts = [
    '今天记录了什么进度呢？',
    '每一次记录都是成长的足迹',
    '坚持记录，见证阅读成长',
    '您的阅读足迹值得被记录',
    '继续记录您的阅读历程'
  ];
  return texts[Math.floor(Math.random() * texts.length)];
};

// 获取今日统计 - 修改为使用统一API + 本地计算
const fetchTodayStats = async () => {
  try {
    console.log('开始获取统计数据...');
    
    // 使用统一的统计API获取总体数据
    const [statsResponse, recordsResponse] = await Promise.all([
      api.get('/leaderboards/my-stats-and-ranks'),
      api.get('/records')
    ]);
    
    console.log('统一统计API响应:', statsResponse.data);
    console.log('阅读记录响应:', recordsResponse.data);
    
    // 计算今日统计
    const today = new Date().toISOString().split('T')[0];
    const todayRecords = recordsResponse.data.filter(record => {
      const recordDate = new Date(record.date_recorded).toISOString().split('T')[0];
      return recordDate === today;
    });
    
    const todayPages = todayRecords.reduce((sum, record) => sum + (record.pages_read || 0), 0);
    const todayCheckins = todayRecords.length;
    
    const newStats = {
      pages: todayPages,
      checkins: todayCheckins,
      totalPages: statsResponse.data.total_pages_read_overall || 0,
      totalBooks: statsResponse.data.total_unique_books_read_overall || 0
    };
    
    console.log('计算后的统计数据:', newStats);
    todayStats.value = newStats;
    
  } catch (err) {
    console.error('获取统计数据失败:', err);
    console.error('错误详情:', err.response?.data);
    
    // 如果统一API也失败，尝试使用原来的今日统计API作为降级方案
    try {
      const response = await api.get('/stats/today');
      todayStats.value = {
        pages: response.data.todayPagesRead || 0,
        checkins: response.data.todayCheckins || 0,
        totalPages: 0,
        totalBooks: 0
      };
    } catch (fallbackErr) {
      console.error('降级API也失败:', fallbackErr);
      // 设置默认值
      todayStats.value = {
        pages: 0,
        checkins: 0,
        totalPages: 0,
        totalBooks: 0
      };
    }
  }
};

// 获取宠物信息
const fetchMyPet = async () => {
  loadingPet.value = true;
  try {
    const response = await api.get('/pets/my');
    userPet.value = response.data;
  } catch (err) {
    if (err.response && err.response.status === 404) {
      showPetInitializationModal.value = true;
      userPet.value = null;
    } else {
      console.error("Fetch pet error:", err);
    }
  } finally {
    loadingPet.value = false;
    petInitializationAttempted.value = true;
  }
};

// 处理宠物初始化完成
const handlePetInitialized = (petData) => {
  userPet.value = petData;
  showPetInitializationModal.value = false;
  ElMessage.success("宠物已成功孵化！");
};

// 获取书籍
const fetchBooks = async () => {
  loading.value = true;
  try {
    const response = await api.get('/user-books/reading?limit=20');
    books.value = response.data;
  } catch (err) {
    ElMessage.error('加载失败');
  } finally {
    loading.value = false;
  }
};

// 计算进度
const getProgress = (book) => {
  if (!book.total_pages || book.total_pages <= 0) return 0;
  const current = book.current_page || 0;
  return Math.min(100, (current / book.total_pages) * 100);
};

// 打卡
const checkIn = (book) => {
  selectedBook.value = book;
  currentPage.value = book.current_page || 0;
  showCheckIn.value = true;
};

// 提交打卡
const submitCheckIn = async () => {
  if (!selectedBook.value) return;
  
  checking.value = true;
        try {
    console.log('开始提交打卡...');
    await api.post(`/user-books/${selectedBook.value.book_id}/check-in`, {
      current_page_read: currentPage.value,
      pages_read_this_session: calculatedPages.value
    });
    console.log('打卡成功，开始刷新数据...');
    ElMessage.success('记录成功！继续保持记录习惯');
    showCheckIn.value = false;
    
    // 刷新数据
    console.log('刷新书籍列表...');
    fetchBooks();
    console.log('刷新统计数据...');
    fetchTodayStats();
    console.log('刷新宠物信息...');
    fetchMyPet(); // 刷新宠物信息
  } catch (err) {
    const message = err.response?.data?.message || '打卡失败';
    console.error('打卡失败:', err);
    ElMessage.error(message);
  } finally {
    checking.value = false;
        }
};

// 完读
const finishBook = async () => {
  if (!selectedBook.value) return;
  // 先关闭打卡弹窗，再显示完读弹窗
  showCheckIn.value = false;
  showFinishDialog.value = true;
};

const handleFinishConfirm = async () => {
  if (!selectedBook.value) return;
  
  finishing.value = true;
  try {
    const response = await api.post(`/user-books/book/${selectedBook.value.book_id}/finish`);
    ElMessage.success(response.data.message);
    showCheckIn.value = false;
    showFinishDialog.value = false;
    
    // 显示阅读总结弹窗
    showReadingSummary(response.data.summary);
    
    fetchBooks();
    fetchTodayStats();
    fetchMyPet(); // 刷新宠物信息
  } catch (error) {
    ElMessage.error('完读失败');
  } finally {
    finishing.value = false;
  }
};

const handleFinishCancel = () => {
  showFinishDialog.value = false;
  ElMessage.info('继续阅读，加油！');
};

// 显示阅读总结弹窗
const showReadingSummary = (summary) => {
  readingSummaryData.value = summary;
  summaryModalVisible.value = true;
};

// 分享成就
const handleShareAchievement = () => {
  // 这里可以添加分享逻辑
  ElMessage.success('分享功能开发中');
};

// 跳转到已完读书籍页面
const goToFinishedBooks = () => {
  summaryModalVisible.value = false;
  router.push('/finished-books');
};

// 开始新书
const handleStartNewBook = () => {
  summaryModalVisible.value = false;
  showAddBook.value = true;
};

// 添加书籍成功
const onBookAdded = () => {
  showAddBook.value = false;
  fetchBooks();
  fetchTodayStats();
};

// 图片加载错误处理
const handleImageError = () => {
  console.error('Error loading image');
};

// 格式化统计数字的计算属性
const formatStatNumber = (num) => {
  return formatNumberSmart(num, {
    precision: 1,
    useChineseUnits: false, // 使用英文单位 K, M, B
    showFullNumber: false
  });
};

onMounted(async () => {
  await fetchMyPet(); // 先检查宠物状态
  fetchBooks();
  fetchTodayStats();
});
</script>

<style scoped>
/* 宠物初始化全屏覆盖 */
.pet-initialization-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
  background: white;
  overflow-y: auto;
}

.home {
  min-height: 100vh;
  background: #ffffff;
  position: relative;
}

.main-content {
  max-width: 900px;
  margin: 0 auto;
  padding: 60px 40px 60px 40px;
  position: relative;
}

/* 欢迎区域 - 极简仪式感 */
.welcome-section {
  text-align: center;
  margin-bottom: 60px;
  position: relative;
}

.welcome-container {
  max-width: 600px;
  margin: 0 auto;
  position: relative;
}

.welcome-title {
  font-size: 48px;
  font-weight: 200;
  color: #000000;
  margin: 0 0 24px 0;
  letter-spacing: 1px;
  line-height: 1.2;
  position: relative;
}

.welcome-divider {
  width: 50px;
  height: 1px;
  background: #000000;
  margin: 0 auto 24px auto;
  position: relative;
}

.welcome-subtitle {
  font-size: 16px;
  font-weight: 300;
  color: #666666;
  margin: 0;
  letter-spacing: 0.5px;
  line-height: 1.6;
}

/* 今日统计 - 极简数据展示 */
.today-stats {
  margin-bottom: 60px;
  position: relative;
}

.stats-grid {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 50px;
  padding: 40px 0;
  border-top: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
  position: relative;
}

.stat-card {
  text-align: center;
  position: relative;
  padding: 8px 16px;
  transition: all 0.3s ease;
}

.stat-number {
  display: block;
  font-size: 42px;
  font-weight: 100;
  color: #000000;
  margin-bottom: 12px;
  letter-spacing: 1px;
  line-height: 1;
  position: relative;
}

.stat-label {
  font-size: 11px;
  font-weight: 400;
  color: #999999;
  letter-spacing: 1px;
  text-transform: uppercase;
  position: relative;
}

.stat-separator {
  width: 1px;
  height: 45px;
  background: #f0f0f0;
  position: relative;
}

/* 快速操作 - 极简卡片 */
.quick-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 50px;
  position: relative;
}

.action-card {
  padding: 32px 28px;
  border: 1px solid #f0f0f0;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.action-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(0,0,0,0.02), transparent);
  transition: left 0.6s ease;
}

.action-card:hover::before {
  left: 100%;
}

.action-card:hover {
  border-color: #000000;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.action-card.primary:hover {
  background: #000000;
  color: #ffffff;
  border-color: #000000;
}

.action-card.secondary:hover {
  background: #f8f8f8;
}

.action-content {
  display: flex;
  align-items: center;
  gap: 20px;
  position: relative;
}

.action-symbol {
  width: 48px;
  height: 48px;
  border: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 200;
  color: #000000;
  transition: all 0.4s ease;
  flex-shrink: 0;
  position: relative;
}

.action-card:hover .action-symbol {
  border-color: #000000;
}

.action-card.primary:hover .action-symbol {
  background: #ffffff;
  color: #000000;
  border-color: #ffffff;
}

.action-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.action-title {
  font-size: 16px;
  font-weight: 300;
  color: #000000;
  letter-spacing: 0.5px;
  transition: color 0.4s ease;
}

.action-desc {
  font-size: 11px;
  font-weight: 300;
  color: #999999;
  letter-spacing: 0.5px;
  transition: color 0.4s ease;
}

.action-card.primary:hover .action-title,
.action-card.primary:hover .action-desc {
  color: #ffffff;
}

/* 继续阅读区域 - 极简书籍展示 */
.continue-reading {
  margin-bottom: 50px;
  position: relative;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 28px;
  margin-bottom: 32px;
  position: relative;
}

.section-title {
  font-size: 20px;
  font-weight: 200;
  color: #000000;
  margin: 0;
  letter-spacing: 1px;
  white-space: nowrap;
  position: relative;
}

.section-line {
  flex: 1;
  height: 1px;
  background: #f0f0f0;
  position: relative;
}

.reading-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.reading-card {
  display: flex;
  gap: 20px;
  padding: 28px;
  border: 1px solid #f8f8f8;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
}

.reading-card::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 1px;
  background: #000000;
  transition: width 0.4s ease;
}

.reading-card:hover::after {
  width: 100%;
}

.reading-card:hover {
  transform: translateY(-1px);
  border-color: #e0e0e0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.book-visual {
  flex-shrink: 0;
  position: relative;
}

.book-cover {
  position: relative;
  overflow: hidden;
}

.cover-image {
  width: 60px;
  height: 90px;
  object-fit: cover;
  filter: grayscale(100%);
  transition: filter 0.4s ease;
}

.reading-card:hover .cover-image {
  filter: grayscale(0%);
}

.cover-placeholder {
  width: 60px;
  height: 90px;
  background: #f8f8f8;
  border: 1px solid #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.4s ease;
  position: relative;
}

.reading-card:hover .cover-placeholder {
  background: #000000;
  border-color: #000000;
}

.placeholder-text {
  font-size: 14px;
  font-weight: 200;
  color: #999999;
  letter-spacing: 1px;
  transition: color 0.4s ease;
  position: relative;
  z-index: 1;
}

.reading-card:hover .placeholder-text {
  color: #ffffff;
}

.book-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
}

.book-title {
  font-size: 16px;
  font-weight: 300;
  color: #000000;
  margin: 0 0 4px 0;
  letter-spacing: 0.5px;
  line-height: 1.4;
  position: relative;
}

.book-author {
  font-size: 11px;
  font-weight: 300;
  color: #999999;
  margin: 0 0 16px 0;
  letter-spacing: 0.5px;
}

.progress-container {
  margin-bottom: 12px;
  position: relative;
}

.progress-bar {
  width: 100%;
  height: 1px;
  background: #f0f0f0;
  margin-bottom: 8px;
  overflow: hidden;
  position: relative;
}

.progress-fill {
  height: 100%;
  background: #000000;
  transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
}

.progress-info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  font-weight: 300;
  color: #999999;
  letter-spacing: 0.5px;
  position: relative;
}

.progress-current {
  color: #000000;
  font-weight: 400;
}

.progress-separator {
  color: #e0e0e0;
}

.progress-total {
  color: #999999;
}

.interaction-hint {
  margin-top: auto;
  position: relative;
}

.hint-text {
  font-size: 9px;
  font-weight: 300;
  color: #cccccc;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  opacity: 0;
  transition: opacity 0.4s ease;
  position: relative;
}

.reading-card:hover .hint-text {
  opacity: 1;
}

.view-more {
  text-align: center;
  position: relative;
}

.view-more-btn {
  padding: 10px 28px;
  border: 1px solid #f0f0f0;
  background: transparent;
  color: #666666;
  font-size: 11px;
  font-weight: 300;
  cursor: pointer;
  transition: all 0.4s ease;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  position: relative;
}

.view-more-btn:hover {
  border-color: #000000;
  color: #000000;
}

/* 空状态 - 极简引导 */
.empty-state {
  text-align: center;
  padding: 60px 0;
  position: relative;
}

.empty-visual {
  margin-bottom: 32px;
  position: relative;
}

.empty-symbol {
  font-size: 70px;
  font-weight: 100;
  color: #f0f0f0;
  line-height: 1;
  letter-spacing: 2px;
  position: relative;
}

.empty-content {
  max-width: 360px;
  margin: 0 auto;
  position: relative;
}

.empty-title {
  font-size: 24px;
  font-weight: 200;
  color: #000000;
  margin: 0 0 16px 0;
  letter-spacing: 1px;
  position: relative;
}

.empty-description {
  font-size: 13px;
  font-weight: 300;
  color: #999999;
  margin: 0 0 32px 0;
  letter-spacing: 0.5px;
  line-height: 1.8;
}

.start-btn {
  padding: 14px 40px;
  border: 1px solid #000000;
  background: transparent;
  color: #000000;
  font-size: 11px;
  font-weight: 300;
  cursor: pointer;
  transition: all 0.4s ease;
  letter-spacing: 1px;
  text-transform: uppercase;
  position: relative;
}

.start-btn:hover {
  background: #000000;
  color: #ffffff;
}

/* 打卡对话框 */
.checkin-dialog {
  padding: 48px;
  background: #ffffff;
  position: relative;
}

.checkin-header {
  text-align: center;
  margin-bottom: 40px;
  position: relative;
}

.checkin-title {
  font-size: 20px;
  font-weight: 300;
  color: #333333;
  margin: 0 0 12px 0;
  letter-spacing: 0.5px;
  position: relative;
}

.checkin-subtitle {
  font-size: 12px;
  font-weight: 300;
  color: #999999;
  margin: 0;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.progress-container {
  margin: 40px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.progress-bar {
  width: 280px;
  height: 1px;
  background: #f0f0f0;
  position: relative;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #333333;
  transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
}

.progress-fill::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 1px;
  height: 100%;
  background: #333333;
  box-shadow: 0 0 8px rgba(51, 51, 51, 0.3);
}

.progress-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 300;
  color: #666666;
  letter-spacing: 0.3px;
}

.progress-current {
  color: #333333;
  font-weight: 400;
}

.progress-separator {
  color: #cccccc;
}

.progress-total {
  color: #888888;
}

.input-section {
  margin: 40px 0;
  text-align: center;
}

.input-label {
  display: block;
  font-size: 12px;
  font-weight: 300;
  color: #666666;
  margin-bottom: 16px;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.page-input-container {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 16px;
}

.page-input {
  width: 120px;
}

.page-input :deep(.el-input__inner) {
  border: none;
  border-bottom: 1px solid #e8e8e8;
  border-radius: 0;
  background: transparent;
  font-size: 16px;
  font-weight: 300;
  text-align: center;
  letter-spacing: 0.5px;
  padding: 12px 0;
}

.page-input :deep(.el-input__inner):focus {
  border-bottom-color: #333333;
  box-shadow: none;
}

.input-suffix {
  font-size: 13px;
  font-weight: 300;
  color: #888888;
  letter-spacing: 0.3px;
}

.pages-hint {
  font-size: 12px;
  font-weight: 300;
  color: #999999;
  letter-spacing: 0.3px;
}

.pages-hint strong {
  color: #333333;
  font-weight: 400;
}

.checkin-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 40px;
}

.btn-cancel,
.btn-confirm,
.btn-finish {
  padding: 12px 24px;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  font-size: 13px;
  font-weight: 300;
  cursor: pointer;
  transition: all 0.3s ease;
  background: transparent;
  letter-spacing: 0.3px;
  min-width: 80px;
}

.btn-cancel {
  color: #666666;
  border-color: #e8e8e8;
}

.btn-cancel:hover {
  background: #666666;
  color: white;
  border-color: #666666;
}

.btn-confirm {
  color: #333333;
  border-color: #dddddd;
}

.btn-confirm:hover:not(:disabled) {
  background: #333333;
  color: white;
  border-color: #333333;
}

.btn-confirm:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-finish {
  color: #333333;
  border-color: #dddddd;
}

.btn-finish:hover:not(:disabled) {
  background: #333333;
  color: white;
  border-color: #333333;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .main-content {
    padding: 50px 28px 50px 28px;
  }
  
  .welcome-title {
    font-size: 42px;
  }
  
  .stat-number {
    font-size: 38px;
  }
  
  .stats-grid {
    gap: 60px;
    padding: 36px 0;
  }
  
  .quick-actions {
    gap: 18px;
  }
  
  .reading-grid {
    grid-template-columns: 1fr;
    gap: 18px;
  }
}

@media (max-width: 768px) {
  .main-content {
    padding: 40px 20px 40px 20px;
  }
  
  .welcome-title {
    font-size: 36px;
  }
  
  .welcome-section {
    margin-bottom: 45px;
  }
  
  .today-stats {
    margin-bottom: 45px;
  }
  
  .stats-grid {
    flex-direction: column;
    gap: 32px;
    padding: 32px 0;
  }
  
  .stat-number {
    font-size: 36px;
  }
  
  .stat-separator {
    width: 35px;
    height: 1px;
  }
  
  .quick-actions {
    grid-template-columns: 1fr;
    gap: 14px;
    margin-bottom: 35px;
  }
  
  .action-card {
    padding: 28px 20px;
  }
  
  .action-content {
    gap: 14px;
  }
  
  .action-symbol {
    width: 40px;
    height: 40px;
    font-size: 16px;
  }
  
  .continue-reading {
    margin-bottom: 35px;
  }
  
  .section-header {
    margin-bottom: 28px;
    gap: 20px;
  }
  
  .reading-card {
    padding: 20px;
    gap: 16px;
  }
  
  .cover-image,
  .cover-placeholder {
    width: 45px;
    height: 68px;
  }
  
  .checkin-dialog {
    padding: 28px 20px;
  }
  
  .current-progress {
    flex-direction: column;
    gap: 20px;
    text-align: center;
  }
  
  .progress-circle {
    width: 65px;
    height: 65px;
  }
  
  .checkin-actions {
    flex-direction: column;
    gap: 8px;
  }
  
  .btn-cancel,
  .btn-confirm,
  .btn-finish {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .main-content {
    padding: 32px 16px 32px 16px;
  }
  
  .welcome-title {
    font-size: 28px;
  }
  
  .welcome-divider {
    width: 35px;
  }
  
  .welcome-section {
    margin-bottom: 32px;
  }
  
  .today-stats {
    margin-bottom: 32px;
  }
  
  .stats-grid {
    padding: 28px 0;
    gap: 28px;
  }
  
  .stat-number {
    font-size: 32px;
  }
  
  .quick-actions {
    margin-bottom: 28px;
  }
  
  .action-card {
    padding: 20px 16px;
  }
  
  .continue-reading {
    margin-bottom: 28px;
  }
  
  .section-header {
    margin-bottom: 20px;
  }
  
  .reading-card {
    padding: 16px;
    gap: 14px;
  }
  
  .cover-image,
  .cover-placeholder {
    width: 38px;
    height: 57px;
  }
  
  .book-title {
    font-size: 14px;
  }
  
  .empty-state {
    padding: 45px 0;
  }
  
  .empty-symbol {
    font-size: 55px;
  }
  
  .empty-title {
    font-size: 20px;
  }
}
</style> 
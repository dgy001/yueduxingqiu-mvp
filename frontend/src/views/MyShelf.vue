<template>
  <div class="shelf">
    <!-- 书籍列表 -->
    <div v-if="loading" class="loading">
      <div class="skeleton" v-for="i in 3" :key="i"></div>
    </div>
    
    <div v-else-if="readingBooks.length === 0" class="empty">
      <div class="empty-circle"></div>
      <h2 class="empty-title">暂无正在阅读的书籍</h2>
      <p class="empty-subtitle">开始您的阅读之旅</p>
    </div>
    
    <div v-else class="books">
      <div v-for="book in readingBooks" :key="book.book_id" class="book">
        <div class="book-cover">
          <img 
            v-if="book.cover_image_url && settings.showBookCovers" 
            :src="book.cover_image_url" 
            :alt="book.title"
            class="cover-image"
            @error="handleImageError"
          />
          <div v-else class="cover-placeholder">
            <div class="placeholder-content">
              <div class="placeholder-icon">书</div>
              <div class="placeholder-title">{{ book.title.substring(0, 4) }}</div>
            </div>
          </div>
        </div>
        
        <div class="book-content">
          <div class="book-info">
            <h3 class="book-title">{{ book.title }}</h3>
            <p class="book-author">{{ book.author }}</p>
            <div class="reading-progress">
              <div class="progress-track">
                <div 
                  class="progress-fill" 
                  :style="{ width: calculateProgress(book.current_page, book.total_pages) + '%' }"
                ></div>
              </div>
              <span class="progress-text">{{ formatPageNumber(book.current_page || 0) }} / {{ formatPageNumber(book.total_pages) }}</span>
            </div>
          </div>
          
          <div class="book-actions">
            <button @click="openCheckInDialog(book)" class="action-btn primary">打卡</button>
            <button @click="confirmFinishBook(book)" class="action-btn secondary">完读</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 打卡对话框 -->
    <div v-if="checkInDialogVisible" class="modal-overlay" @click="handleCheckInDialogClose">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">阅读打卡</h3>
          <p class="modal-subtitle">{{ selectedBook?.title }}</p>
        </div>
        
        <div class="modal-body">
          <div class="input-group">
            <label class="input-label">当前页数</label>
            <input 
              v-model.number="checkInForm.current_page_read" 
              type="number" 
              :min="selectedBook?.current_page || 0"
              :max="selectedBook?.total_pages"
              class="input-field"
              placeholder="输入页数"
            />
            <p class="input-hint">本次阅读 {{ calculatedPages }} 页</p>
          </div>
        </div>
        
        <div class="modal-footer">
          <button @click="handleCheckInDialogClose" class="modal-btn cancel">取消</button>
          <button 
            @click="submitCheckIn"
            :disabled="submittingCheckIn || checkInForm.current_page_read <= (selectedBook?.current_page || 0)"
            class="modal-btn confirm"
          >
            {{ submittingCheckIn ? '提交中...' : '确认打卡' }}
          </button>
          <button 
            v-if="checkInForm.current_page_read >= selectedBook?.total_pages"
            @click="confirmFinishBook(selectedBook)"
            :disabled="finishingBookId === selectedBook?.book_id"
            class="modal-btn confirm"
          >
            {{ finishingBookId === selectedBook?.book_id ? '完成中...' : '标记完读' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 阅读总结弹窗 -->
    <ReadingSummaryModal
      :visible="summaryModalVisible"
      :summaryData="readingSummaryData"
      @close="summaryModalVisible = false"
      @share="handleShareAchievement"
      @view-finished="goToFinishedBooks"
      @start-new="handleStartNewBook"
    />

    <!-- 完读确认弹窗 -->
    <FinishBookDialog
      :visible="showFinishDialog"
      :book="finishingBook"
      :confirming="finishingBookId !== null"
      @confirm="handleFinishConfirm"
      @cancel="handleFinishCancel"
    />

    <!-- 完读总结对话框 -->
    <div v-if="summaryModalVisible" class="modal-overlay" @click="summaryModalVisible = false">
      <div class="modal summary-modal" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">恭喜完读</h3>
        </div>
        <div class="modal-body">
          <div v-if="readingSummaryData" class="summary-content">
            <h4 class="summary-book">{{ readingSummaryData.book_title }}</h4>
            <div class="summary-stats">
              <div class="stat-item">
                <span class="stat-label">阅读天数</span>
                <span class="stat-value">{{ readingSummaryData.reading_days }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">打卡次数</span>
                <span class="stat-value">{{ readingSummaryData.total_checkins }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="goToFinishedBooks" class="modal-btn confirm">查看已完读书籍</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import { useSettings } from '../store/settings';
import api from '../services/api';
import FinishBookDialog from '../components/FinishBookDialog.vue';
import ReadingSummaryModal from '../components/ReadingSummaryModal.vue';
import { formatNumberSmart } from '../utils/formatNumber';

const router = useRouter();
const { settings } = useSettings();

const loading = ref(true);
const readingBooks = ref([]);
const checkInDialogVisible = ref(false);
const selectedBook = ref(null);
const submittingCheckIn = ref(false);
const finishingBookId = ref(null);
const summaryModalVisible = ref(false);
const readingSummaryData = ref(null);
const showFinishDialog = ref(false);
const finishingBook = ref(null);

const checkInForm = reactive({
  current_page_read: null
});

// 计算本次阅读页数
const calculatedPages = computed(() => {
  if (!checkInForm.current_page_read || !selectedBook.value) {
    return 0;
  }
  const currentProgress = selectedBook.value.current_page || 0;
  const totalPages = selectedBook.value.total_pages || 0;
  const newProgress = Math.min(checkInForm.current_page_read, totalPages); // 限制不超过总页数
  return Math.max(0, newProgress - currentProgress);
});

const fetchReadingBooks = async () => {
  loading.value = true;
  try {
    const response = await api.get('/user-books/reading');
    readingBooks.value = response.data;
  } catch (error) {
    ElMessage.error('获取书架信息失败');
    console.error('Error fetching reading books:', error);
  } finally {
    loading.value = false;
  }
};

const calculateProgress = (currentPage, totalPages) => {
  if (!totalPages || totalPages === 0) return 0;
  const progress = Math.round((currentPage || 0) / totalPages * 100);
  return Math.min(progress, 100);
};

const openCheckInDialog = (book) => {
  selectedBook.value = book;
  checkInForm.current_page_read = book.current_page || 0;
  checkInDialogVisible.value = true;
};

const handleCheckInDialogClose = () => {
  checkInDialogVisible.value = false;
  selectedBook.value = null;
  checkInForm.current_page_read = null;
};

const submitCheckIn = async () => {
  const maxPages = selectedBook.value?.total_pages || 0;
  const currentPages = selectedBook.value?.current_page || 0;
  
  if (!checkInForm.current_page_read || checkInForm.current_page_read < currentPages) {
    ElMessage.error('请输入有效的页数');
    return;
  }
  
  if (checkInForm.current_page_read > maxPages) {
    ElMessage.error(`页数不能超过总页数 ${maxPages}`);
    return;
  }

  submittingCheckIn.value = true;
  
  try {
    const requestData = {
      current_page_read: Math.min(checkInForm.current_page_read, maxPages), // 确保不超过总页数
      pages_read_this_session: calculatedPages.value // 传递本次阅读的页数
    };
    
    await api.post(`/user-books/${selectedBook.value.book_id}/check-in`, requestData);
    
    ElMessage.success('阅读打卡成功！');
    handleCheckInDialogClose();
    
    // 刷新书架数据
    await fetchReadingBooks();
    
  } catch (error) {
    const message = error.response?.data?.message || '打卡失败';
    ElMessage.error(message);
  } finally {
    submittingCheckIn.value = false;
  }
};

const confirmFinishBook = async (book) => {
  finishingBook.value = book;
  showFinishDialog.value = true;
};

const handleFinishConfirm = async () => {
  if (!finishingBook.value) return;
  
  finishingBookId.value = finishingBook.value.book_id;
  try {
    const response = await api.post(`/user-books/book/${finishingBook.value.book_id}/finish`);
    ElMessage.success(response.data.message);
    
    // Show Reading Summary Modal
    showReadingSummary(response.data.summary);

    // 关闭打卡对话框
    handleCheckInDialogClose();
    
    fetchReadingBooks();
    showFinishDialog.value = false;
    finishingBook.value = null;
  } catch (err) {
    ElMessage.error(err.response?.data?.message || '标记为"已读完"失败');
  } finally {
    finishingBookId.value = null;
  }
};

const handleFinishCancel = () => {
  showFinishDialog.value = false;
  finishingBook.value = null;
  ElMessage.info('继续阅读，加油！');
};

const showReadingSummary = (summary) => {
  readingSummaryData.value = summary;
  summaryModalVisible.value = true;
};

const goToFinishedBooks = () => {
  summaryModalVisible.value = false;
  router.push('/finished-books');
};

const handleImageError = () => {
  // Handle image loading error
  console.error('Error loading image');
};

const handleShareAchievement = () => {
  // Implementation for sharing achievement
  console.log('Sharing achievement');
};

const handleStartNewBook = () => {
  // Implementation for starting a new book
  console.log('Starting a new book');
};

// 格式化页数显示
const formatPageNumber = (num) => {
  return formatNumberSmart(num, {
    precision: 1,
    useChineseUnits: false, // 使用英文单位 K, M, B
    showFullNumber: false
  });
};

onMounted(() => {
  fetchReadingBooks();
});
</script>

<style scoped>
.shelf {
  max-width: 720px;
  margin: 0 auto;
  padding: 160px 48px 120px 48px;
  min-height: calc(100vh - 280px);
}

/* 加载状态 */
.loading {
  display: flex;
  flex-direction: column;
  gap: 40px;
  margin-top: 80px;
}

.skeleton {
  height: 140px;
  background: linear-gradient(90deg, #fafafa 25%, #f0f0f0 50%, #fafafa 75%);
  background-size: 200% 100%;
  animation: loading 2s infinite ease-in-out;
  border-radius: 2px;
}

@keyframes loading {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* 空状态 */
.empty {
  text-align: center;
  padding: 160px 0;
  margin-top: 80px;
}

.empty-circle {
  width: 1px;
  height: 1px;
  border-radius: 50%;
  background: #e8e8e8;
  margin: 0 auto 80px auto;
  position: relative;
}

.empty-circle::before {
  content: '';
  position: absolute;
  top: -40px;
  left: -40px;
  width: 80px;
  height: 80px;
  border: 1px solid #f0f0f0;
  border-radius: 50%;
}

.empty-title {
  font-size: 24px;
  font-weight: 300;
  color: #333;
  margin: 0 0 16px 0;
  letter-spacing: 0.5px;
}

.empty-subtitle {
  font-size: 16px;
  font-weight: 300;
  color: #999;
  margin: 0;
  letter-spacing: 0.3px;
}

/* 书籍列表 */
.books {
  display: flex;
  flex-direction: column;
  gap: 48px;
  margin-top: 80px;
}

.book {
  display: flex;
  gap: 32px;
  padding: 48px 0;
  border-bottom: 1px solid #f8f8f8;
  transition: all 0.4s ease;
}

.book:last-child {
  border-bottom: none;
}

.book:hover {
  transform: translateY(-1px);
}

.book-cover {
  flex-shrink: 0;
}

.cover-image {
  width: 72px;
  height: 108px;
  border-radius: 1px;
  object-fit: cover;
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.06);
}

/* 封面占位符样式 */
.cover-placeholder {
  width: 72px;
  height: 108px;
  background: linear-gradient(135deg, #f8f8f8 0%, #f0f0f0 100%);
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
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
  font-size: 24px;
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
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.book-content {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.book-info {
  flex: 1;
  padding-right: 32px;
}

.book-title {
  margin: 0 0 12px 0;
  font-size: 20px;
  font-weight: 400;
  color: #222;
  line-height: 1.4;
  letter-spacing: 0.3px;
}

.book-author {
  margin: 0 0 24px 0;
  font-size: 14px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.2px;
}

.reading-progress {
  display: flex;
  align-items: center;
  gap: 16px;
}

.progress-track {
  flex: 1;
  height: 1px;
  background: #f0f0f0;
  position: relative;
  max-width: 200px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #333;
  transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
}

.progress-fill::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 1px;
  height: 100%;
  background: #333;
  box-shadow: 0 0 6px rgba(51, 51, 51, 0.2);
}

.progress-text {
  font-size: 12px;
  font-weight: 300;
  color: #aaa;
  white-space: nowrap;
  letter-spacing: 0.5px;
}

.book-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-self: flex-start;
}

.action-btn {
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

.action-btn.primary {
  color: #333;
  border-color: #ddd;
}

.action-btn.primary:hover {
  background: #333;
  color: white;
  border-color: #333;
}

.action-btn.secondary {
  color: #666;
  border-color: #e8e8e8;
}

.action-btn.secondary:hover {
  background: #666;
  color: white;
  border-color: #666;
}

/* 对话框 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

/* 通用弹窗样式 */
.modal {
  background: white;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  padding: 32px 24px;
  max-width: 480px;
  width: 90%;
  box-shadow: 0 8px 48px rgba(0, 0, 0, 0.08);
  margin: 16px;
}

.modal-header {
  text-align: center;
  margin-bottom: 32px;
}

.modal-title {
  margin: 0 0 16px 0;
  font-size: 22px;
  font-weight: 300;
  color: #222;
  letter-spacing: 0.5px;
}

.modal-subtitle {
  margin: 0;
  font-size: 16px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

.modal-body {
  margin-bottom: 48px;
}

.input-group {
  text-align: center;
}

.input-label {
  display: block;
  margin-bottom: 16px;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

.input-field {
  width: 200px;
  padding: 16px 0;
  border: none;
  border-bottom: 1px solid #e8e8e8;
  font-size: 18px;
  font-weight: 300;
  text-align: center;
  background: transparent;
  letter-spacing: 0.5px;
}

.input-field:focus {
  outline: none;
  border-bottom-color: #333;
}

.input-field::placeholder {
  color: #ccc;
}

.input-hint {
  margin: 16px 0 0 0;
  font-size: 12px;
  font-weight: 300;
  color: #aaa;
  letter-spacing: 0.3px;
}

.modal-footer {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.modal-btn {
  padding: 16px 32px;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  font-size: 14px;
  font-weight: 300;
  cursor: pointer;
  transition: all 0.3s ease;
  background: transparent;
  letter-spacing: 0.3px;
  min-width: 100px;
}

.modal-btn.cancel {
  color: #666;
  border-color: #e8e8e8;
}

.modal-btn.cancel:hover {
  background: #f8f8f8;
}

.modal-btn.confirm {
  color: #333;
  border-color: #ddd;
}

.modal-btn.confirm:hover {
  background: #333;
  color: white;
  border-color: #333;
}

.modal-btn.confirm:disabled {
  background: #f8f8f8;
  color: #ccc;
  border-color: #f0f0f0;
  cursor: not-allowed;
}

.summary-modal .summary-content {
  text-align: center;
  padding: 32px 0;
}

.summary-book {
  margin: 0 0 32px 0;
  font-size: 18px;
  font-weight: 400;
  color: #222;
  letter-spacing: 0.3px;
}

.summary-stats {
  display: flex;
  justify-content: center;
  gap: 48px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  display: block;
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
}

.stat-value {
  font-size: 20px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.5px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .shelf {
    padding: 120px 24px 80px 24px;
    min-height: calc(100vh - 200px);
  }
  
  .empty {
    padding: 120px 0;
  }
  
  .empty-circle::before {
    width: 60px;
    height: 60px;
    top: -30px;
    left: -30px;
  }
  
  .empty-title {
    font-size: 20px;
  }
  
  .empty-subtitle {
    font-size: 14px;
  }
  
  .books {
    gap: 32px;
    margin-top: 60px;
  }
  
  .book {
    padding: 32px 0;
    gap: 20px;
  }
  
  .book-cover {
    align-self: flex-start;
  }
  
  .cover-image, .cover-placeholder {
    width: 56px;
    height: 84px;
  }
  
  .placeholder-icon {
    width: 18px;
    height: 18px;
  }
  
  .book-content {
    flex-direction: column;
    gap: 20px;
  }
  
  .book-info {
    padding-right: 0;
  }
  
  .book-title {
    font-size: 18px;
    margin-bottom: 8px;
  }
  
  .book-author {
    font-size: 13px;
    margin-bottom: 16px;
  }
  
  .progress-track {
    max-width: 150px;
  }
  
  .book-actions {
    flex-direction: row;
    gap: 8px;
    align-self: flex-start;
  }
  
  .action-btn {
    padding: 10px 20px;
    font-size: 12px;
    min-width: 70px;
  }
  
  .modal {
    padding: 48px 32px;
    margin: 24px;
  }
  
  .modal-header {
    margin-bottom: 32px;
  }
  
  .modal-title {
    font-size: 20px;
  }
  
  .modal-body {
    margin-bottom: 32px;
  }
  
  .input-field {
    width: 160px;
    padding: 12px 0;
    font-size: 16px;
  }
  
  .summary-stats {
    gap: 32px;
  }
}

@media (max-width: 480px) {
  .shelf {
    padding: 100px 16px 60px 16px;
  }
  
  .book {
    flex-direction: column;
    gap: 16px;
    padding: 24px 0;
  }
  
  .book-content {
    gap: 16px;
  }
  
  .book-actions {
    justify-content: flex-start;
  }
  
  .modal {
    padding: 32px 24px;
    margin: 16px;
  }
  
  .summary-stats {
    flex-direction: column;
    gap: 16px;
  }
}
</style>

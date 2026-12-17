<template>
  <div class="isbn-lookup">
    <!-- 扫描区域 - 极简仪式感 -->
    <div class="scan-section">
      <div class="scan-ceremony">
        <div class="scan-circle"></div>
        <h1 class="scan-title">发现新书</h1>
        <p class="scan-subtitle">扫描或输入ISBN，开启阅读之旅</p>
      </div>

      <!-- 扫描按钮 - 主要操作 -->
      <button 
        @click="toggleScanner" 
        :class="['scan-button', { 'scanning': isScanning }]"
        :disabled="loading"
      >
        <div class="scan-icon">
          <div v-if="!isScanning" class="camera-icon">📷</div>
          <div v-else class="stop-icon">⏹</div>
    </div>
        <span class="scan-text">{{ isScanning ? '停止扫描' : '扫描条码' }}</span>
      </button>

      <!-- 扫描器视频区域 -->
      <div v-if="showScanner" class="scanner-container">
      <IsbnScanner 
          :is-active="scannerActive" 
          @isbn-found="onIsbnFound"
          @scan-error="onScanError"
          @permission-status="onScannerStatus"
          @camera-status="onScannerStatus"
          @scanning-status="onScannerStatus"
      />
    </div>
    
      <!-- 手动输入区域 -->
      <div v-if="!isScanning" class="input-section">
        <div class="input-container">
          <input 
          v-model.trim="isbn" 
            placeholder="或输入ISBN号码"
          @keyup.enter="lookup"
            :disabled="loading"
            class="isbn-input"
          />
          <button 
              @click="() => lookup()" 
            :disabled="!isbn || loading" 
            class="lookup-button"
                >
            {{ loading ? '查找中...' : '查找' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="error-message">
      {{ error }}
    </div>

    <!-- 书籍结果区域 -->
    <div v-if="book" class="book-result">
      <div class="book-preview">
        <div class="book-cover">
          <img 
            v-if="book.cover_image_url"
            :src="book.cover_image_url"
            :alt="book.title"
            class="cover-image"
          />
          <div v-else class="no-cover">
            <span class="book-icon">📖</span>
          </div>
        </div>
        
        <div class="book-details">
          <h2 class="book-title">{{ book.title }}</h2>
          <p v-if="book.author" class="book-author">{{ book.author }}</p>
          <p class="book-isbn">{{ book.isbn }}</p>
        </div>
      </div>
      
      <!-- 页数设置 -->
      <div class="pages-section">
        <label class="pages-label">总页数</label>
        <input 
          v-model.number="pages" 
          type="number"
          :placeholder="book.total_pages ? book.total_pages.toString() : '请输入页数'"
          min="1"
          class="pages-input"
          />
          <div class="pages-hint">
          {{ book.total_pages ? `系统检测到 ${book.total_pages} 页` : '用于计算阅读进度' }}
        </div>
      </div>

      <!-- 添加按钮 -->
      <button 
        @click="addToShelf" 
        :disabled="adding || !pages || pages <= 0 || !isAuthenticated"
        class="add-button"
      >
        {{ adding ? '添加中...' : isAuthenticated ? '添加到书架' : '请先登录' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import api from '../services/api';
import IsbnScanner from './IsbnScanner.vue';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '../store/auth';

const emit = defineEmits(['book-added-to-shelf']);
const authStore = useAuthStore();
const router = useRouter();

// 状态
const isbn = ref('');
const pages = ref(null);
const loading = ref(false);
const adding = ref(false);
const error = ref('');
const book = ref(null);

// 扫描器状态
const showScanner = ref(false);
const scannerActive = ref(false);
const isScanning = computed(() => showScanner.value && scannerActive.value);

// 用户认证状态
const isAuthenticated = computed(() => authStore.isAuthenticated);

// 切换扫描器
const toggleScanner = () => {
  if (isScanning.value) {
    scannerActive.value = false;
    showScanner.value = false;
  } else {
    // 清理状态
    error.value = '';
    book.value = null;
    isbn.value = '';
    pages.value = null;

    showScanner.value = true;
    setTimeout(() => scannerActive.value = true, 50);
  }
};

// 扫描器事件
const onScannerStatus = (status) => {
  if (status.state === 'error' || status.state === 'denied') {
    scannerActive.value = false;
    showScanner.value = false;
  }
};

// 查找书籍
const lookup = async (isbnCode = isbn.value) => {
  if (!isbnCode) return;
  
  loading.value = true;
  error.value = '';
  book.value = null;
  pages.value = null;

  try {
    const response = await api.get(`/books/lookup/${isbnCode}`);
    book.value = response.data;
    
    // 自动设置页数
    if (book.value.total_pages) {
      pages.value = book.value.total_pages;
    }
    
    ElMessage.success('找到书籍');
  } catch (err) {
    error.value = '未找到书籍信息';
    ElMessage.error('查找失败');
  } finally {
    loading.value = false;
  }
};

// 扫描成功
const onIsbnFound = (scannedIsbn) => {
  isbn.value = scannedIsbn;
  scannerActive.value = false;
  showScanner.value = false;
  lookup(scannedIsbn);
};

// 扫描错误
const onScanError = (err) => {
  error.value = `扫描失败: ${err}`;
};

// 添加到书架
const addToShelf = async () => {
  if (!book.value) return;
  
  // 检查登录状态
  if (!isAuthenticated.value) {
    ElMessage.info('请先登录');
    return;
  }

  // 检查是否设置了页数
  if (!pages.value || pages.value <= 0) {
    ElMessage.warning('请设置书籍的总页数');
    return;
  }

  adding.value = true;
  try {
    await api.post('/user-books/add-from-isbn', {
      isbn: book.value.isbn,
      total_pages_override: pages.value
    });
    
    ElMessage.success('已添加到书架');
    emit('book-added-to-shelf', book.value);
    
    // 重置
    isbn.value = '';
    book.value = null;
    pages.value = null;
    error.value = '';
  } catch (err) {
    console.error('添加书籍失败:', err);
    
    if (err.response?.status === 409) {
      ElMessage.warning('这本书已经在您的书架中了');
    } else if (err.response?.status === 401) {
      ElMessage.error('登录状态已过期，请重新登录');
      authStore.logout();
    } else {
      ElMessage.error('添加失败，请稍后重试');
    }
  } finally {
    adding.value = false;
  }
};
</script>

<style scoped>
.isbn-lookup {
  min-height: 100vh;
  background: #fafafa;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 5% 80px 5%;
  max-width: 800px;
  margin: 0 auto;
}

/* 扫描仪式感区域 */
.scan-section {
  width: 100%;
  margin-bottom: 60px;
}

.scan-ceremony {
  text-align: center;
  margin-bottom: 60px;
}

.scan-circle {
  width: 1px;
  height: 1px;
  border-radius: 50%;
  background: #e8e8e8;
  margin: 0 auto 40px auto;
  position: relative;
}

.scan-circle::before {
  content: '';
  position: absolute;
  top: -30px;
  left: -30px;
  width: 60px;
  height: 60px;
  border: 1px solid #f0f0f0;
  border-radius: 50%;
}

.scan-title {
  margin: 0 0 16px 0;
  font-size: 32px;
  font-weight: 300;
  color: #222;
  letter-spacing: 0.5px;
}

.scan-subtitle {
  margin: 0;
  font-size: 16px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

/* 扫描按钮 */
.scan-button {
  width: 100%;
  max-width: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 32px;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  background: white;
  cursor: pointer;
  transition: all 0.3s ease;
  margin: 0 auto 40px auto;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.scan-button:hover:not(:disabled) {
  transform: translateY(-2px);
  border-color: #e8e8e8;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

.scan-button.scanning {
  border-color: #333;
  background: #fafafa;
}

.scan-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.scan-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #333;
  color: white;
  border-radius: 50%;
  font-size: 24px;
}

.scan-button.scanning .scan-icon {
  background: #666;
}

.scan-text {
  font-size: 18px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.3px;
}

/* 扫描器容器 */
.scanner-container {
  margin-bottom: 40px;
  border-radius: 1px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

/* 输入区域 */
.input-section {
  width: 100%;
  max-width: 500px;
  margin: 0 auto;
}

.input-container {
  display: flex;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  background: white;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.isbn-input {
  flex: 1;
  padding: 24px 32px;
  border: none;
  background: transparent;
  font-size: 16px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.3px;
}

.isbn-input:focus {
  outline: none;
}

.isbn-input::placeholder {
  color: #999;
  font-weight: 300;
}

.lookup-button {
  padding: 24px 32px;
  border: none;
  border-left: 1px solid #f0f0f0;
  background: #333;
  color: white;
  font-size: 16px;
  font-weight: 300;
  letter-spacing: 0.3px;
  cursor: pointer;
  transition: background 0.3s ease;
}

.lookup-button:hover:not(:disabled) {
  background: #555;
}

.lookup-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 错误信息 */
.error-message {
  width: 100%;
  max-width: 500px;
  padding: 20px 32px;
  background: #fff5f5;
  border: 1px solid #fed7d7;
  border-radius: 1px;
  color: #c53030;
  font-size: 14px;
  font-weight: 300;
  text-align: center;
  letter-spacing: 0.3px;
  margin-bottom: 40px;
}

/* 书籍结果区域 */
.book-result {
  width: 100%;
  max-width: 500px;
  background: white;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  padding: 40px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.book-preview {
  display: flex;
  gap: 24px;
  margin-bottom: 40px;
  align-items: flex-start;
}

.book-cover {
  width: 80px;
  height: 120px;
  flex-shrink: 0;
  border-radius: 1px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.cover-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.no-cover {
  width: 100%;
  height: 100%;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  color: #999;
}

.book-details {
  flex: 1;
  min-width: 0;
}

.book-title {
  margin: 0 0 12px 0;
  font-size: 20px;
  font-weight: 400;
  color: #222;
  letter-spacing: 0.3px;
  line-height: 1.4;
}

.book-author {
  margin: 0 0 8px 0;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

.book-isbn {
  margin: 0;
  font-size: 12px;
  font-weight: 300;
  color: #999;
  font-family: monospace;
  letter-spacing: 0.5px;
}

/* 页数设置区域 */
.pages-section {
  margin-bottom: 40px;
}

.pages-label {
  display: block;
  font-size: 14px;
  font-weight: 300;
  color: #333;
  margin-bottom: 12px;
  letter-spacing: 0.3px;
}

.pages-input {
  width: 100%;
  padding: 20px 0;
  border: none;
  border-bottom: 1px solid #f0f0f0;
  background: transparent;
  font-size: 18px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.3px;
  transition: border-color 0.3s ease;
}

.pages-input:focus {
  outline: none;
  border-bottom-color: #333;
}

.pages-input::placeholder {
  color: #999;
  font-weight: 300;
}

.pages-hint {
  margin-top: 12px;
  font-size: 12px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
}

/* 添加按钮 */
.add-button {
  width: 100%;
  padding: 24px;
  border: none;
  border-radius: 1px;
  background: #333;
  color: white;
  font-size: 16px;
  font-weight: 300;
  letter-spacing: 0.3px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.add-button:hover:not(:disabled) {
  background: #555;
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.add-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .isbn-lookup {
    padding: 40px 6% 60px 6%;
  }
  
  .scan-title {
    font-size: 28px;
  }
  
  .scan-subtitle {
    font-size: 14px;
  }
  
  .scan-button {
    padding: 24px;
    gap: 16px;
  }
  
  .scan-icon {
    width: 40px;
    height: 40px;
    font-size: 20px;
  }
  
  .scan-text {
    font-size: 16px;
  }
  
  .isbn-input,
  .lookup-button {
    padding: 20px 24px;
    font-size: 15px;
  }
  
  .book-result {
    padding: 32px 24px;
  }
  
  .book-preview {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 20px;
  }
  
  .book-cover {
    width: 100px;
    height: 150px;
  }
}

@media (max-width: 480px) {
  .isbn-lookup {
    padding: 30px 4% 50px 4%;
  }
  
  .scan-title {
    font-size: 24px;
  }
  
  .scan-button {
    padding: 20px;
  }
  
  .book-result {
    padding: 24px 20px;
  }
}
</style> 
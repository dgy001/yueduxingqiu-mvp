<template>
  <div v-if="visible" :class="['summary-overlay', { closing: isClosing }]" @click="handleClose">
    <div :class="['summary-container', { closing: isClosing }]" @click.stop>
      <!-- 主要内容区域 -->
      <div class="summary-content">
        <!-- 仪式感标题区域 -->
        <div class="achievement-header">
          <div class="ceremony-circle">
            <div class="completion-symbol">◇</div>
            <div class="symbol-rays">
              <div v-for="i in 8" :key="i" class="ray" :style="{ transform: `rotate(${i * 45}deg)` }"></div>
            </div>
          </div>
          <h1 class="achievement-title">阅读完成</h1>
          <div class="achievement-divider"></div>
          <p class="achievement-subtitle">每一次完读，都是心灵的成长</p>
        </div>

        <!-- 书籍信息展示 -->
        <div class="book-showcase">
          <div class="showcase-step">
            <span class="step-number">01</span>
            <span class="step-label">完读成就</span>
          </div>
          
          <div class="book-display">
            <div class="book-cover-container">
              <div class="book-cover-frame">
                <!-- 加载状态 -->
                <div v-if="coverLoading && (summaryData?.cover_image_url || summaryData?.book_cover)" class="cover-loading">
                  <div class="loading-spinner"></div>
                </div>
                
                <!-- 书籍封面 -->
                <img 
                  v-if="(summaryData?.cover_image_url || summaryData?.book_cover) && !coverError"
                  :src="summaryData?.cover_image_url || summaryData?.book_cover"
                  :alt="summaryData?.book_title || summaryData?.title"
                  class="book-cover-image"
                  @load="handleCoverLoad"
                  @error="handleCoverError"
                  :style="{ opacity: coverLoading ? 0 : 1 }"
                />
                
                <!-- 封面加载失败或无封面时的占位符 -->
                <div v-if="(!summaryData?.cover_image_url && !summaryData?.book_cover) || coverError" class="book-cover-placeholder">
                  <span class="book-icon">书</span>
                  <div v-if="coverError" class="error-hint">封面加载失败</div>
                </div>
              </div>
              <div class="completion-badge">完读</div>
            </div>
            
            <div class="book-details">
              <h2 class="book-title">{{ summaryData?.book_title }}</h2>
              <p v-if="summaryData?.book_author" class="book-author">{{ summaryData.book_author }}</p>
              <div class="completion-timestamp">
                <span class="timestamp-label">完成时间</span>
                <span class="timestamp-value">{{ formatCompletionTime() }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 阅读成就统计 -->
        <div class="achievement-stats">
          <div class="showcase-step">
            <span class="step-number">02</span>
            <span class="step-label">阅读足迹</span>
          </div>
          
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-number">{{ summaryData?.total_pages || 0 }}</div>
              <div class="stat-label">总页数</div>
            </div>

            <div class="stat-card">
              <div class="stat-number">{{ summaryData?.reading_days || 0 }}</div>
              <div class="stat-label">阅读天数</div>
            </div>

            <div class="stat-card">
              <div class="stat-number">{{ summaryData?.total_checkins || 0 }}</div>
              <div class="stat-label">打卡次数</div>
            </div>
          </div>
        </div>

        <!-- 激励语句 -->
        <div class="motivation-section">
          <div class="motivation-quote">
            <div class="quote-mark">"</div>
            <p class="quote-text">{{ getMotivationalQuote() }}</p>
            <div class="quote-mark">"</div>
          </div>
          <div class="motivation-author">— 致每一位坚持阅读的您</div>
        </div>

        <!-- 操作按钮区域 -->
        <div class="action-section">
          <div class="action-buttons">
            <button @click="viewFinishedBooks" class="action-btn primary">
              <span class="btn-text">查看书架</span>
            </button>
            
            <button @click="startNewBook" class="action-btn secondary">
              <span class="btn-text">开始新书</span>
            </button>
          </div>
          
          <button @click="handleClose" class="close-btn">
            <span class="close-text">继续探索</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const props = defineProps({
  visible: Boolean,
  summaryData: Object
});

const emit = defineEmits(['close', 'share', 'view-finished', 'start-new']);

// 控制动画状态
const isClosing = ref(false);
// 书籍封面加载状态
const coverLoading = ref(true);
const coverError = ref(false);

// 监听props变化，重置封面加载状态
watch(() => props.visible, (newVal) => {
  if (newVal) {
    coverLoading.value = true;
    coverError.value = false;
  }
});

// 格式化完成时间
const formatCompletionTime = () => {
  const now = new Date();
  const options = { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  return now.toLocaleDateString('zh-CN', options);
};

// 获取激励语句
const getMotivationalQuote = () => {
  const quotes = [
    '每一页都是成长的足迹，每一本书都是心灵的旅程',
    '阅读不仅是获取知识，更是与智慧的对话',
    '完成一本书，就是完成一次心灵的修行',
    '书籍是人类进步的阶梯，您已经又向上迈进了一步',
    '在文字的海洋中，您找到了属于自己的宝藏'
  ];
  
  return quotes[Math.floor(Math.random() * quotes.length)];
};

// 书籍封面处理
const handleCoverLoad = () => {
  coverLoading.value = false;
  coverError.value = false;
};

const handleCoverError = () => {
  coverLoading.value = false;
  coverError.value = true;
};

// 事件处理 - 恢复原来的动画效果但放慢三倍
const handleClose = () => {
  isClosing.value = true;
  // 将动画时长延长到2400ms（原来800ms的三倍）
  setTimeout(() => {
    isClosing.value = false;
    emit('close');
  }, 2400);
};

const shareAchievement = () => {
  emit('share');
};

const viewFinishedBooks = () => {
  handleClose();
  setTimeout(() => {
    emit('view-finished');
    router.push('/finished-books');
  }, 1200); // 调整为2400ms的一半
};

const startNewBook = () => {
  handleClose();
  setTimeout(() => {
    emit('start-new');
    router.push('/');
  }, 1200); // 调整为2400ms的一半
};
</script>

<style scoped>
.summary-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(250, 250, 250, 0.98);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 5000;
  animation: overlayFadeIn 0.4s ease-out;
  overflow-y: auto;
  padding: 20px;
}

@keyframes overlayFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes overlayFadeOut {
  from {
    opacity: 1;
    backdrop-filter: blur(8px);
  }
  to {
    opacity: 0;
    backdrop-filter: blur(0px);
  }
}

.summary-container {
  background: #ffffff;
  border: 1px solid #f0f0f0;
  max-width: 1200px;
  width: 100%;
  max-height: 95vh;
  overflow-y: auto;
  position: relative;
  animation: containerSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.1);
}

@keyframes containerSlideUp {
  from {
    opacity: 0;
    transform: translateY(40px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes containerSlideDown {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(60px) scale(0.95);
  }
}

/* 主要内容区域 */
.summary-content {
  padding: 80px 60px 60px 60px;
  min-height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 1000px;
  margin: 0 auto;
}

/* 仪式感标题区域 */
.achievement-header {
  text-align: center;
  margin-bottom: 100px;
  position: relative;
  width: 100%;
}

.ceremony-circle {
  width: 120px;
  height: 120px;
  border: 2px solid #ffd700;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  margin: 0 auto 40px auto;
  background: #ffffff;
  animation: circlePulse 3s ease-in-out infinite;
}

@keyframes circlePulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(255, 215, 0, 0.3);
  }
  50% {
    transform: scale(1.05);
    box-shadow: 0 0 0 20px rgba(255, 215, 0, 0);
  }
}

.completion-symbol {
  font-size: 40px;
  color: #ffd700;
  background: #ffffff;
  animation: symbolRotate 8s linear infinite;
  z-index: 2;
  position: relative;
}

@keyframes symbolRotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.symbol-rays {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  animation: raysRotate 12s linear infinite;
}

@keyframes raysRotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.ray {
  position: absolute;
  width: 1px;
  height: 40px;
  background: linear-gradient(to bottom, #ffd700, transparent);
  top: -20px;
  left: 50%;
  transform-origin: 50% 80px;
  opacity: 0.6;
}

.achievement-title {
  font-size: 48px;
  font-weight: 200;
  color: #000000;
  margin: 0 0 32px 0;
  letter-spacing: 1px;
  animation: titleFadeIn 0.8s ease-out 0.3s both;
}

@keyframes titleFadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.achievement-divider {
  width: 80px;
  height: 2px;
  background: #ffd700;
  margin: 0 auto 32px auto;
  animation: dividerExpand 0.8s ease-out 0.5s both;
}

@keyframes dividerExpand {
  from {
    width: 0;
  }
  to {
    width: 80px;
  }
}

.achievement-subtitle {
  font-size: 16px;
  font-weight: 300;
  color: #666666;
  margin: 0;
  letter-spacing: 0.5px;
  animation: subtitleFadeIn 0.8s ease-out 0.7s both;
}

@keyframes subtitleFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

/* 书籍展示区域 */
.book-showcase {
  width: 100%;
  margin-bottom: 100px;
  animation: showcaseFadeIn 0.8s ease-out 0.9s both;
}

@keyframes showcaseFadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.showcase-step {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 60px;
  justify-content: center;
}

.step-number {
  width: 48px;
  height: 48px;
  border: 1px solid #e8e8e8;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 300;
  color: #666666;
  background: white;
}

.step-label {
  font-size: 18px;
  font-weight: 300;
  color: #333333;
  letter-spacing: 0.3px;
}

.book-display {
  display: flex;
  gap: 60px;
  padding: 60px;
  border: 1px solid #f0f0f0;
  background: #fafafa;
  align-items: center;
  justify-content: center;
  max-width: 800px;
  margin: 0 auto;
}

.book-cover-container {
  position: relative;
  flex-shrink: 0;
}

.book-cover-frame {
  width: 120px;
  height: 180px;
  overflow: hidden;
  position: relative;
  border: 1px solid #e0e0e0;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

.book-cover-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: grayscale(100%);
  transition: opacity 0.3s ease;
}

.book-cover-placeholder {
  width: 100%;
  height: 100%;
  background: #f8f8f8;
  border: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: #999999;
  font-weight: 300;
}

.book-icon {
  margin-bottom: 8px;
}

.error-hint {
  font-size: 10px;
  color: #ff6b6b;
  margin-top: 4px;
  text-align: center;
  line-height: 1.2;
}

/* 加载状态 */
.cover-loading {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: #f8f8f8;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid #f0f0f0;
  border-top: 2px solid #999999;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.completion-badge {
  position: absolute;
  top: -12px;
  right: -12px;
  background: #ffd700;
  color: #000000;
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0.5px;
  border-radius: 20px;
  animation: badgeSlide 0.6s ease-out 1.2s both;
  box-shadow: 0 4px 12px rgba(255, 215, 0, 0.3);
}

@keyframes badgeSlide {
  from {
    transform: translateX(20px);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

.book-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.book-title {
  font-size: 32px;
  font-weight: 300;
  color: #000000;
  margin: 0 0 16px 0;
  letter-spacing: 0.5px;
  line-height: 1.3;
}

.book-author {
  font-size: 16px;
  font-weight: 300;
  color: #666666;
  margin: 0 0 32px 0;
  letter-spacing: 0.3px;
}

.completion-timestamp {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.timestamp-label {
  font-size: 10px;
  font-weight: 300;
  color: #999999;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.timestamp-value {
  font-size: 12px;
  font-weight: 300;
  color: #333333;
  letter-spacing: 0.3px;
}

/* 成就统计区域 */
.achievement-stats {
  width: 100%;
  margin-bottom: 100px;
  animation: statsFadeIn 0.8s ease-out 1.1s both;
}

@keyframes statsFadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 40px;
  max-width: 900px;
  margin: 0 auto;
}

.stat-card {
  background: #ffffff;
  border: 1px solid #f0f0f0;
  padding: 50px 24px;
  text-align: center;
  position: relative;
  transition: all 0.3s ease;
  animation: cardSlideUp 0.6s ease-out both;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.stat-card:nth-child(1) { animation-delay: 1.3s; }
.stat-card:nth-child(2) { animation-delay: 1.5s; }
.stat-card:nth-child(3) { animation-delay: 1.7s; }

@keyframes cardSlideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.stat-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 3px;
  background: #ffd700;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
}

.stat-number {
  font-size: 42px;
  font-weight: 200;
  color: #000000;
  margin-bottom: 12px;
  display: block;
  letter-spacing: 0.5px;
}

.stat-label {
  font-size: 14px;
  font-weight: 300;
  color: #666666;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

/* 激励语句 */
.motivation-section {
  text-align: center;
  margin-bottom: 80px;
  padding: 60px;
  border: 1px solid #f0f0f0;
  background: #fafafa;
  animation: motivationFadeIn 0.8s ease-out 1.9s both;
  max-width: 800px;
  margin-left: auto;
  margin-right: auto;
  margin-bottom: 80px;
}

@keyframes motivationFadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.motivation-quote {
  position: relative;
  margin-bottom: 20px;
}

.quote-mark {
  font-size: 48px;
  color: #ffd700;
  font-weight: 200;
  line-height: 1;
  opacity: 0.8;
}

.quote-text {
  font-size: 20px;
  font-weight: 300;
  color: #333333;
  margin: 24px 0;
  letter-spacing: 0.3px;
  line-height: 1.6;
  font-style: italic;
}

.motivation-author {
  font-size: 14px;
  font-weight: 300;
  color: #666666;
  letter-spacing: 0.5px;
}

/* 操作按钮区域 */
.action-section {
  text-align: center;
  animation: actionFadeIn 0.8s ease-out 2.1s both;
  width: 100%;
}

@keyframes actionFadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.action-buttons {
  display: flex;
  gap: 24px;
  justify-content: center;
  margin-bottom: 40px;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px 40px;
  border: 1px solid #e0e0e0;
  background: #ffffff;
  color: #333333;
  font-size: 16px;
  font-weight: 300;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 0.3px;
  text-decoration: none;
  min-width: 160px;
  border-radius: 1px;
}

.action-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

.action-btn.primary {
  background: #000000;
  color: #ffffff;
  border-color: #000000;
}

.action-btn.primary:hover {
  background: #333333;
  border-color: #333333;
}

.action-btn.secondary {
  border-color: #ffd700;
  color: #000000;
}

.action-btn.secondary:hover {
  background: #ffd700;
  color: #000000;
  border-color: #ffd700;
}

.close-btn {
  background: transparent;
  border: none;
  color: #999999;
  font-size: 14px;
  font-weight: 300;
  cursor: pointer;
  padding: 16px 32px;
  letter-spacing: 0.5px;
  transition: color 0.3s ease;
}

.close-btn:hover {
  color: #333333;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .summary-content {
    padding: 60px 40px 50px 40px;
  }
  
  .book-display {
    gap: 40px;
    padding: 40px;
  }
  
  .stats-grid {
    gap: 30px;
  }
}

@media (max-width: 768px) {
  .summary-container {
    margin: 10px;
    max-height: 95vh;
  }
  
  .summary-content {
    padding: 40px 24px 32px 24px;
  }
  
  .achievement-title {
    font-size: 36px;
  }
  
  .ceremony-circle {
    width: 80px;
    height: 80px;
  }
  
  .completion-symbol {
    font-size: 28px;
  }
  
  .book-display {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 32px;
    padding: 40px 24px;
  }
  
  .book-cover-frame {
    width: 100px;
    height: 150px;
  }
  
  .book-title {
    font-size: 24px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  
  .action-buttons {
    flex-direction: column;
    align-items: center;
  }
  
  .action-btn {
    width: 100%;
    max-width: 280px;
  }
}

@media (max-width: 480px) {
  .summary-content {
    padding: 32px 20px 24px 20px;
  }
  
  .achievement-title {
    font-size: 28px;
  }
  
  .ceremony-circle {
    width: 60px;
    height: 60px;
  }
  
  .completion-symbol {
    font-size: 20px;
  }
  
  .book-title {
    font-size: 20px;
  }
  
  .stat-card {
    padding: 32px 16px;
  }
  
  .stat-number {
    font-size: 32px;
  }
  
  .quote-text {
    font-size: 16px;
  }
  
  .action-btn {
    padding: 16px 32px;
    font-size: 14px;
  }
}

/* 关闭动画 - 恢复原来的简单效果但放慢三倍 */
.summary-overlay.closing {
  animation: overlayFadeOut 2.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

.summary-container.closing {
  animation: containerSlideDown 2.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

@keyframes overlayFadeOut {
  from {
    opacity: 1;
    backdrop-filter: blur(8px);
  }
  to {
    opacity: 0;
    backdrop-filter: blur(0px);
  }
}

@keyframes containerSlideDown {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(60px) scale(0.95);
  }
}
</style> 
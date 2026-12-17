<template>
  <div v-if="visible" class="dialog-overlay" @click="handleCancel">
    <div class="finish-dialog" @click.stop>
      <!-- 仪式感标题区域 -->
      <div class="dialog-header">
        <div class="completion-symbol">○</div>
        <h2 class="dialog-title">完成阅读</h2>
        <p class="dialog-subtitle">确认已读完这本书</p>
      </div>

      <!-- 书籍信息区域 -->
      <div class="book-info">
        <div class="book-cover">
          <img 
            v-if="book?.cover_image_url"
            :src="book.cover_image_url"
            :alt="book.title"
            class="cover-image"
          />
          <div v-else class="no-cover">
            <span class="book-icon">📖</span>
          </div>
        </div>
        
        <div class="book-details">
          <h3 class="book-title">{{ book?.title }}</h3>
          <p v-if="book?.author" class="book-author">{{ book.author }}</p>
          <div class="completion-note">
            完读后将移至已完成书籍列表
          </div>
        </div>
      </div>

      <!-- 操作按钮区域 -->
      <div class="dialog-actions">
        <button @click="handleCancel" class="btn-cancel">
          继续阅读
        </button>
        <button @click="handleConfirm" :disabled="confirming" class="btn-confirm">
          {{ confirming ? '确认中...' : '确认完读' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const props = defineProps({
  visible: Boolean,
  book: Object,
  confirming: Boolean
});

const emit = defineEmits(['confirm', 'cancel']);

const handleConfirm = () => {
  emit('confirm');
};

const handleCancel = () => {
  emit('cancel');
};
</script>

<style scoped>
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.finish-dialog {
  background: white;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  padding: 60px 48px 48px 48px;
  max-width: 480px;
  width: 90%;
  box-shadow: 0 8px 48px rgba(0, 0, 0, 0.08);
  animation: slideUp 0.3s ease;
  position: relative;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 标题区域 */
.dialog-header {
  text-align: center;
  margin-bottom: 48px;
  position: relative;
}

.completion-symbol {
  width: 60px;
  height: 60px;
  border: 1px solid #e8e8e8;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 32px auto;
  font-size: 24px;
  font-weight: 100;
  color: #333;
  background: #fafafa;
  position: relative;
}

.completion-symbol::before {
  content: '';
  position: absolute;
  top: -1px;
  left: -1px;
  right: -1px;
  bottom: -1px;
  border: 1px solid #f8f8f8;
  border-radius: 50%;
}

.dialog-title {
  font-size: 24px;
  font-weight: 300;
  color: #222;
  margin: 0 0 12px 0;
  letter-spacing: 0.5px;
}

.dialog-subtitle {
  font-size: 14px;
  font-weight: 300;
  color: #888;
  margin: 0;
  letter-spacing: 0.3px;
}

/* 书籍信息区域 */
.book-info {
  display: flex;
  gap: 24px;
  margin-bottom: 48px;
  align-items: flex-start;
  padding: 32px 0;
  border-top: 1px solid #f8f8f8;
  border-bottom: 1px solid #f8f8f8;
}

.book-cover {
  width: 64px;
  height: 96px;
  flex-shrink: 0;
  border-radius: 1px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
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
  font-size: 24px;
  color: #999;
}

.book-details {
  flex: 1;
  min-width: 0;
}

.book-title {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 400;
  color: #222;
  letter-spacing: 0.3px;
  line-height: 1.4;
}

.book-author {
  margin: 0 0 16px 0;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

.completion-note {
  font-size: 12px;
  font-weight: 300;
  color: #999;
  letter-spacing: 0.3px;
  line-height: 1.5;
}

/* 操作按钮区域 */
.dialog-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.btn-cancel,
.btn-confirm {
  padding: 16px 32px;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  font-size: 14px;
  font-weight: 300;
  cursor: pointer;
  transition: all 0.3s ease;
  background: transparent;
  letter-spacing: 0.3px;
  min-width: 120px;
}

.btn-cancel {
  color: #666;
  border-color: #e8e8e8;
}

.btn-cancel:hover {
  background: #f8f8f8;
  border-color: #ddd;
}

.btn-confirm {
  color: #333;
  border-color: #ddd;
}

.btn-confirm:hover:not(:disabled) {
  background: #333;
  color: white;
  border-color: #333;
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.btn-confirm:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .finish-dialog {
    padding: 48px 32px 40px 32px;
    margin: 16px;
  }
  
  .dialog-title {
    font-size: 22px;
  }
  
  .book-info {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 20px;
  }
  
  .book-cover {
    width: 80px;
    height: 120px;
  }
  
  .dialog-actions {
    flex-direction: column;
  }
  
  .btn-cancel,
  .btn-confirm {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .finish-dialog {
    padding: 40px 24px 32px 24px;
  }
  
  .completion-symbol {
    width: 50px;
    height: 50px;
    font-size: 20px;
    margin-bottom: 24px;
  }
  
  .dialog-title {
    font-size: 20px;
  }
  
  .btn-cancel,
  .btn-confirm {
    padding: 14px 24px;
    font-size: 13px;
  }
}
</style> 
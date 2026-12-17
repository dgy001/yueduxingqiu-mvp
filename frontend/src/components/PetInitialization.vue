<template>
  <div class="pet-initialization">
    <!-- 仪式感标题区域 -->
    <div class="ceremony-header">
      <div class="ceremony-circle"></div>
      <h1 class="ceremony-title">孵化你的阅读伙伴</h1>
      <p class="ceremony-subtitle">每一次阅读，都是与知识的相遇</p>
    </div>

    <!-- 宠物选择区域 -->
    <div class="pet-selection">
      <div class="selection-step">
        <span class="step-number">01</span>
        <span class="step-label">选择伙伴类型</span>
      </div>
      
      <div class="pet-types">
        <div 
          v-for="pet in petTypes" 
          :key="pet.value"
          @click="selectPetType(pet.value)"
          :class="['pet-type-card', { selected: form.type === pet.value }]"
        >
          <div class="pet-icon">{{ pet.icon }}</div>
          <h3 class="pet-name">{{ pet.label }}</h3>
          <p class="pet-description">{{ pet.description }}</p>
        </div>
      </div>
    </div>

    <!-- 命名区域 -->
    <div v-if="form.type" class="pet-naming">
      <div class="selection-step">
        <span class="step-number">02</span>
        <span class="step-label">为伙伴命名</span>
      </div>
      
      <div class="naming-container">
        <input 
          v-model="form.name" 
          @keyup.enter="submitPetInitialization"
          placeholder="输入名字"
          class="pet-name-input"
          maxlength="20"
        />
        <div class="input-hint">一个好名字，是友谊的开始</div>
      </div>
    </div>

    <!-- 确认区域 -->
    <div v-if="form.type && form.name.trim()" class="confirmation">
      <div class="confirmation-preview">
        <div class="preview-icon">{{ getPetIcon(form.type) }}</div>
        <div class="preview-info">
          <h3 class="preview-name">{{ form.name }}</h3>
          <p class="preview-type">{{ getPetLabel(form.type) }}</p>
        </div>
      </div>
      
      <button 
        @click="submitPetInitialization" 
        :disabled="loading"
        class="ceremony-button"
      >
        <span v-if="loading">孵化中...</span>
        <span v-else>开始阅读之旅</span>
      </button>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="error-section">
      <div class="error-message">{{ error }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import api from '../services/api';

const emit = defineEmits(['pet-initialized']);

const form = reactive({
  name: '',
  type: '',
});

const loading = ref(false);
const error = ref(null);

const petTypes = [
  {
    value: 'Dragon',
    label: '博学小龙',
    icon: '龙',
    description: '智慧与力量的象征，陪伴你征服知识的海洋'
  },
  {
    value: 'SpiritFox',
    label: '智慧灵狐',
    icon: '狐',
    description: '敏捷与聪慧的代表，引导你发现阅读的奥秘'
  },
  {
    value: 'BookwormBuddy',
    label: '勤奋书虫',
    icon: '虫',
    description: '专注与坚持的伙伴，与你共度每一个阅读时光'
  }
];

const selectPetType = (type) => {
  form.type = type;
  error.value = null;
};

const getPetIcon = (type) => {
  const pet = petTypes.find(p => p.value === type);
  return pet ? pet.icon : '';
};

const getPetLabel = (type) => {
  const pet = petTypes.find(p => p.value === type);
  return pet ? pet.label : '';
};

const submitPetInitialization = async () => {
  if (!form.name.trim() || !form.type) {
    error.value = '请完成所有选择';
    return;
  }

      loading.value = true;
      error.value = null;
  
      try {
    const response = await api.post('/pets/initialize', {
      name: form.name.trim(),
      type: form.type
    });
    emit('pet-initialized', response.data);
      } catch (err) {
    error.value = err.response?.data?.message || '孵化失败，请重试';
        console.error("Pet initialization error:", err);
      } finally {
        loading.value = false;
      }
};
</script>

<style scoped>
.pet-initialization {
  min-height: 100vh;
  background: #fafafa;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 5% 80px 5%;
  max-width: 1400px;
  margin: 0 auto;
}

/* 仪式感标题区域 */
.ceremony-header {
  text-align: center;
  margin-bottom: 80px;
  width: 100%;
}

.ceremony-circle {
  width: 1px;
  height: 1px;
  border-radius: 50%;
  background: #e8e8e8;
  margin: 0 auto 60px auto;
  position: relative;
}

.ceremony-circle::before {
  content: '';
  position: absolute;
  top: -40px;
  left: -40px;
  width: 80px;
  height: 80px;
  border: 1px solid #f0f0f0;
  border-radius: 50%;
}

.ceremony-title {
  margin: 0 0 16px 0;
  font-size: 36px;
  font-weight: 300;
  color: #222;
  letter-spacing: 0.5px;
}

.ceremony-subtitle {
  margin: 0;
  font-size: 18px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

/* 选择步骤 */
.selection-step {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 50px;
  justify-content: center;
}

.step-number {
  width: 36px;
  height: 36px;
  border: 1px solid #e8e8e8;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  background: white;
}

.step-label {
  font-size: 16px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.3px;
}

/* 宠物选择区域 */
.pet-selection {
  width: 100%;
  margin-bottom: 80px;
}

.pet-types {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 40px;
  max-width: 1000px;
  margin: 0 auto;
}

.pet-type-card {
  padding: 40px 32px;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  background: white;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  min-height: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.pet-type-card:hover {
  transform: translateY(-3px);
  border-color: #e8e8e8;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
}

.pet-type-card.selected {
  border-color: #333;
  background: #fafafa;
  transform: translateY(-3px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
}

.pet-icon {
  font-size: 56px;
  margin-bottom: 20px;
  color: #333;
}

.pet-name {
  margin: 0 0 12px 0;
  font-size: 18px;
  font-weight: 400;
  color: #222;
  letter-spacing: 0.3px;
}

.pet-description {
  margin: 0;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  line-height: 1.6;
  letter-spacing: 0.3px;
}

/* 命名区域 */
.pet-naming {
  width: 100%;
  margin-bottom: 80px;
}

.naming-container {
  max-width: 500px;
  margin: 0 auto;
  text-align: center;
}

.pet-name-input {
  width: 100%;
  padding: 24px 0;
  border: none;
  border-bottom: 2px solid #f0f0f0;
  background: transparent;
  font-size: 20px;
  font-weight: 300;
  text-align: center;
  color: #333;
  letter-spacing: 0.5px;
  transition: border-color 0.3s ease;
}

.pet-name-input:focus {
  outline: none;
  border-bottom-color: #333;
}

.pet-name-input::placeholder {
  color: #999;
  font-weight: 300;
}

.input-hint {
  margin-top: 20px;
  font-size: 14px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
}

/* 确认区域 */
.confirmation {
  width: 100%;
  text-align: center;
}

.confirmation-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  margin-bottom: 50px;
  padding: 32px;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  background: white;
  max-width: 400px;
  margin-left: auto;
  margin-right: auto;
  margin-bottom: 50px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.preview-icon {
  font-size: 40px;
  color: #333;
}

.preview-info {
  text-align: left;
}

.preview-name {
  margin: 0 0 6px 0;
  font-size: 18px;
  font-weight: 400;
  color: #222;
  letter-spacing: 0.3px;
}

.preview-type {
  margin: 0;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
}

.ceremony-button {
  padding: 24px 60px;
  background: #333;
  color: white;
  border: none;
  border-radius: 1px;
  font-size: 18px;
  font-weight: 300;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.ceremony-button:hover:not(:disabled) {
  background: #555;
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.ceremony-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

/* 错误提示 */
.error-section {
  margin-top: 40px;
  width: 100%;
  max-width: 500px;
}

.error-message {
  padding: 20px 32px;
  background: #fff5f5;
  border: 1px solid #fed7d7;
  border-radius: 1px;
  color: #c53030;
  font-size: 14px;
  font-weight: 300;
  text-align: center;
  letter-spacing: 0.3px;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .pet-initialization {
    max-width: 1000px;
    padding: 60px 4% 80px 4%;
  }
  
  .pet-types {
    max-width: 800px;
    gap: 32px;
  }
  
  .ceremony-title {
    font-size: 32px;
  }
}

@media (max-width: 900px) {
  .pet-types {
    grid-template-columns: 1fr;
    max-width: 400px;
    gap: 24px;
  }
  
  .pet-type-card {
    padding: 32px 24px;
    min-height: 160px;
  }
  
  .pet-icon {
    font-size: 48px;
  }
}

@media (max-width: 768px) {
  .pet-initialization {
    padding: 40px 6% 60px 6%;
  }
  
  .ceremony-title {
    font-size: 28px;
  }
  
  .ceremony-subtitle {
    font-size: 16px;
  }
  
  .confirmation-preview {
    flex-direction: column;
    gap: 20px;
    text-align: center;
    padding: 24px;
  }
  
  .preview-info {
    text-align: center;
  }
  
  .ceremony-button {
    padding: 20px 48px;
    font-size: 16px;
  }
}

@media (max-width: 480px) {
  .pet-initialization {
    padding: 30px 4% 50px 4%;
  }
  
  .ceremony-title {
    font-size: 24px;
  }
  
  .pet-type-card {
    padding: 24px 20px;
    min-height: 140px;
  }
  
  .pet-icon {
    font-size: 40px;
  }
  
  .ceremony-button {
    padding: 18px 40px;
    font-size: 15px;
  }
}
</style> 
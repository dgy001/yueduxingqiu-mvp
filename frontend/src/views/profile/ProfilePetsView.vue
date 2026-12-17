<template>
  <div class="profile-pets-view">
    <!-- Pet Initialization Modal - 全屏覆盖 -->
    <div v-if="showPetInitializationModal" class="pet-initialization-overlay">
      <PetInitialization @pet-initialized="handlePetInitialized" />
    </div>
    
    <!-- 宠物中心主要内容 -->
    <div v-else class="pets-main-content">
      <!-- 页面标题区域 -->
      <div class="pets-header">
        <div class="header-circle"></div>
        <h1 class="pets-title">宠物中心</h1>
        <div class="title-divider"></div>
        <p class="pets-subtitle">与您的阅读伙伴一同成长</p>
      </div>

      <!-- 宠物信息展示 -->
      <div v-if="loadingPet" class="loading-section">
        <div class="loading-container">
          <div class="loading-spinner"></div>
          <p class="loading-text">正在召唤您的宠物...</p>
        </div>
      </div>

      <div v-else-if="userPet" class="pet-content">
        <!-- 宠物基本信息 -->
        <div class="pet-info-section">
          <div class="section-step">
            <span class="step-label">宠物信息</span>
          </div>
          
          <div class="pet-info-card">
            <div class="pet-avatar">
              <div class="avatar-circle">
                <span class="pet-icon">{{ getPetIcon(userPet.type) }}</span>
              </div>
              <div class="pet-level-badge">Lv.{{ userPet.level }}</div>
            </div>
            
            <div class="pet-details">
              <h2 class="pet-name">{{ userPet.name }}</h2>
              <p class="pet-type">{{ getPetTypeName(userPet.type) }}</p>
              <div class="pet-status">
                <span class="status-label">状态</span>
                <span class="status-value">健康成长中</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 成长数据 -->
        <div class="growth-section">
          <div class="section-step">
            <span class="step-label">成长数据</span>
          </div>
          
          <div class="growth-stats">
            <div class="stat-item">
              <div class="stat-label">当前等级</div>
              <div class="stat-value">{{ userPet.level }}</div>
            </div>
            
            <div class="stat-item">
              <div class="stat-label">经验值</div>
              <div class="stat-value">{{ userPet.experience_points }}</div>
            </div>
            
            <div class="stat-item">
              <div class="stat-label">升级所需</div>
              <div class="stat-value">{{ userPet.xp_needed_for_next_level || 100 }}</div>
            </div>
          </div>
          
          <!-- 经验进度条 -->
          <div class="experience-progress">
            <div class="progress-label">
              <span>成长进度</span>
              <span class="progress-text">{{ experiencePercentage }}%</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" :style="{ width: experiencePercentage + '%' }"></div>
            </div>
          </div>
        </div>

        <!-- 互动提示 -->
        <div class="interaction-section">
          <div class="interaction-card">
            <div class="interaction-icon">✦</div>
            <div class="interaction-content">
              <h3 class="interaction-title">继续阅读</h3>
              <p class="interaction-desc">每次阅读打卡都会为您的宠物带来经验值</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 无宠物状态 -->
      <div v-else-if="!loadingPet && !userPet && petInitializationAttempted" class="empty-state">
        <div class="empty-container">
          <div class="empty-icon">◇</div>
          <h3 class="empty-title">还没有宠物</h3>
          <p class="empty-desc">完成首次阅读打卡即可领养您的专属阅读伙伴</p>
          <button @click="$router.push('/')" class="empty-action">开始阅读</button>
        </div>
      </div>

      <!-- 错误状态 -->
      <div v-if="petError" class="error-section">
        <div class="error-container">
          <div class="error-icon">!</div>
          <p class="error-message">{{ petError }}</p>
          <button @click="fetchMyPet" class="error-retry">重试</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import api from '../../services/api';
import PetInitialization from '../../components/PetInitialization.vue';
import { ElMessage } from 'element-plus';

const userPet = ref(null);
const loadingPet = ref(true);
const petError = ref(null);
const showPetInitializationModal = ref(false);
const petInitializationAttempted = ref(false);

// 计算经验百分比
const experiencePercentage = computed(() => {
  if (!userPet.value || !userPet.value.experience_points) return 0;
  
  console.log('宠物数据:', userPet.value);
  console.log('总经验值:', userPet.value.experience_points);
  console.log('当前等级:', userPet.value.level);
  
  const currentLevel = userPet.value.level || 1;
  const totalExperience = userPet.value.experience_points || 0;
  
  // 计算当前等级所需的基础经验值
  // 等级1->2需要100经验，等级2->3需要150经验，等级3->4需要200经验
  const calculateXpForLevel = (level) => {
    return 100 + (level - 1) * 50; // 与后端逻辑保持一致
  };
  
  // 计算到达当前等级所需的总经验值
  let totalXpForCurrentLevel = 0;
  for (let i = 1; i < currentLevel; i++) {
    totalXpForCurrentLevel += calculateXpForLevel(i);
  }
  
  // 计算当前等级内的经验值进度
  const experienceInCurrentLevel = totalExperience - totalXpForCurrentLevel;
  const xpNeededForNextLevel = calculateXpForLevel(currentLevel);
  
  console.log('到达当前等级的基础经验:', totalXpForCurrentLevel);
  console.log('当前等级内的经验:', experienceInCurrentLevel);
  console.log('升级所需经验:', xpNeededForNextLevel);
  
  // 计算百分比
  const percentage = Math.min(Math.max((experienceInCurrentLevel / xpNeededForNextLevel) * 100, 0), 100);
  
  console.log('计算百分比:', percentage + '%');
  
  return Math.round(percentage);
});

// 获取宠物图标
const getPetIcon = (type) => {
  const petIcons = {
    'Dragon': '龙',
    'SpiritFox': '狐',
    'BookwormBuddy': '虫'
  };
  return petIcons[type] || '星';
};

// 获取宠物类型名称
const getPetTypeName = (type) => {
  const petNames = {
    'Dragon': '博学小龙',
    'SpiritFox': '智慧灵狐',
    'BookwormBuddy': '勤奋书虫'
  };
  return petNames[type] || type;
};

const fetchMyPet = async () => {
  loadingPet.value = true;
  petError.value = null;
  try {
    const response = await api.get('/pets/my');
    console.log('获取到的宠物数据:', response.data);
    userPet.value = response.data;
    showPetInitializationModal.value = false;
  } catch (err) {
    if (err.response && err.response.status === 404) {
      showPetInitializationModal.value = true;
      userPet.value = null;
    } else {
      petError.value = "获取宠物信息失败";
      console.error("Fetch pet error:", err);
      ElMessage.error(petError.value);
    }
  } finally {
    loadingPet.value = false;
    petInitializationAttempted.value = true;
  }
};

const handlePetInitialized = (petData) => {
  userPet.value = petData;
  showPetInitializationModal.value = false;
  ElMessage.success("宠物已成功孵化！");
};

onMounted(fetchMyPet);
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

.profile-pets-view {
  min-height: 80vh;
  background: #ffffff;
}

.pets-main-content {
  max-width: 800px;
  margin: 0 auto;
  padding: 0 20px;
}

/* 页面标题区域 */
.pets-header {
  text-align: center;
  margin-bottom: 80px;
  padding-top: 40px;
}

.header-circle {
  width: 1px;
  height: 1px;
  border-radius: 50%;
  background: #e8e8e8;
  margin: 0 auto 40px auto;
  position: relative;
}

.header-circle::before {
  content: '';
  position: absolute;
  top: -30px;
  left: -30px;
  width: 60px;
  height: 60px;
  border: 1px solid #f0f0f0;
  border-radius: 50%;
}

.pets-title {
  font-size: 36px;
  font-weight: 200;
  color: #000000;
  margin: 0 0 24px 0;
  letter-spacing: 1px;
}

.title-divider {
  width: 60px;
  height: 1px;
  background: #000000;
  margin: 0 auto 24px auto;
}

.pets-subtitle {
  font-size: 16px;
  font-weight: 300;
  color: #666666;
  margin: 0;
  letter-spacing: 0.5px;
}

/* 加载状态 */
.loading-section {
  text-align: center;
  padding: 80px 0;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 2px solid #f0f0f0;
  border-top: 2px solid #333333;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-text {
  font-size: 14px;
  font-weight: 300;
  color: #666666;
  margin: 0;
  letter-spacing: 0.3px;
}

/* 宠物内容区域 */
.pet-content {
  display: flex;
  flex-direction: column;
  gap: 60px;
}

/* 步骤标识 */
.section-step {
  margin-bottom: 40px;
}

.step-label {
  font-size: 16px;
  font-weight: 300;
  color: #333333;
  letter-spacing: 0.3px;
}

/* 宠物信息卡片 */
.pet-info-card {
  display: flex;
  align-items: center;
  gap: 40px;
  padding: 40px;
  border: 1px solid #f0f0f0;
  background: #fafafa;
  border-radius: 1px;
}

.pet-avatar {
  position: relative;
  flex-shrink: 0;
}

.avatar-circle {
  width: 100px;
  height: 100px;
  border: 2px solid #e8e8e8;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  position: relative;
}

.pet-icon {
  font-size: 40px;
  color: #333333;
}

.pet-level-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #000000;
  color: #ffffff;
  padding: 4px 12px;
  font-size: 10px;
  font-weight: 400;
  letter-spacing: 0.5px;
  border-radius: 12px;
}

.pet-details {
  flex: 1;
}

.pet-name {
  font-size: 24px;
  font-weight: 300;
  color: #000000;
  margin: 0 0 8px 0;
  letter-spacing: 0.5px;
}

.pet-type {
  font-size: 14px;
  font-weight: 300;
  color: #666666;
  margin: 0 0 20px 0;
  letter-spacing: 0.3px;
}

.pet-status {
  display: flex;
  gap: 12px;
  align-items: center;
}

.status-label {
  font-size: 12px;
  font-weight: 300;
  color: #999999;
  letter-spacing: 0.3px;
}

.status-value {
  font-size: 12px;
  font-weight: 300;
  color: #333333;
  letter-spacing: 0.3px;
}

/* 成长数据 */
.growth-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 32px;
  margin-bottom: 40px;
}

.stat-item {
  text-align: center;
  padding: 32px 16px;
  border: 1px solid #f0f0f0;
  background: #ffffff;
  border-radius: 1px;
}

.stat-label {
  font-size: 12px;
  font-weight: 300;
  color: #666666;
  margin-bottom: 12px;
  letter-spacing: 0.3px;
  text-transform: uppercase;
}

.stat-value {
  font-size: 28px;
  font-weight: 200;
  color: #000000;
  letter-spacing: 0.5px;
}

/* 经验进度条 */
.experience-progress {
  padding: 32px;
  border: 1px solid #f0f0f0;
  background: #fafafa;
  border-radius: 1px;
}

.progress-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  font-size: 14px;
  font-weight: 300;
  color: #333333;
  letter-spacing: 0.3px;
}

.progress-text {
  color: #666666;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.progress-fill {
  height: 100%;
  background: #000000;
  transition: width 0.3s ease;
  border-radius: 4px;
  min-width: 0;
  max-width: 100%;
  position: relative;
}

/* 确保进度条在没有经验时也显示背景 */
.progress-bar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: #f0f0f0;
  z-index: 1;
}

.progress-fill {
  position: relative;
  z-index: 2;
}

/* 互动提示 */
.interaction-card {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 32px;
  border: 1px solid #f0f0f0;
  background: #fafafa;
  border-radius: 1px;
}

.interaction-icon {
  font-size: 32px;
  color: #333333;
  flex-shrink: 0;
}

.interaction-content {
  flex: 1;
}

.interaction-title {
  font-size: 18px;
  font-weight: 300;
  color: #000000;
  margin: 0 0 8px 0;
  letter-spacing: 0.3px;
}

.interaction-desc {
  font-size: 14px;
  font-weight: 300;
  color: #666666;
  margin: 0;
  letter-spacing: 0.3px;
  line-height: 1.5;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 80px 0;
}

.empty-container {
  max-width: 400px;
  margin: 0 auto;
}

.empty-icon {
  font-size: 48px;
  color: #cccccc;
  margin-bottom: 24px;
}

.empty-title {
  font-size: 20px;
  font-weight: 300;
  color: #333333;
  margin: 0 0 16px 0;
  letter-spacing: 0.3px;
}

.empty-desc {
  font-size: 14px;
  font-weight: 300;
  color: #666666;
  margin: 0 0 32px 0;
  letter-spacing: 0.3px;
  line-height: 1.6;
}

.empty-action {
  padding: 16px 32px;
  background: #000000;
  color: #ffffff;
  border: none;
  border-radius: 1px;
  font-size: 14px;
  font-weight: 300;
  letter-spacing: 0.3px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.empty-action:hover {
  background: #333333;
  transform: translateY(-1px);
}

/* 错误状态 */
.error-section {
  text-align: center;
  padding: 40px 0;
}

.error-container {
  max-width: 400px;
  margin: 0 auto;
  padding: 32px;
  border: 1px solid #ffebee;
  background: #fafafa;
  border-radius: 1px;
}

.error-icon {
  font-size: 32px;
  color: #ff6b6b;
  margin-bottom: 16px;
}

.error-message { 
  font-size: 14px;
  font-weight: 300;
  color: #666666;
  margin: 0 0 24px 0;
  letter-spacing: 0.3px;
}

.error-retry {
  padding: 12px 24px;
  background: transparent;
  color: #333333;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  font-size: 12px;
  font-weight: 300;
  letter-spacing: 0.3px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.error-retry:hover {
  background: #f8f8f8;
  border-color: #cccccc;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .pets-main-content {
    padding: 0 16px;
  }
  
  .pets-header {
    margin-bottom: 60px;
  }
  
  .pets-title {
    font-size: 28px;
  }
  
  .pet-info-card {
    flex-direction: column;
    text-align: center;
    gap: 24px;
    padding: 32px 24px;
  }
  
  .growth-stats {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .stat-item {
    padding: 24px 16px;
  }
  
  .stat-value {
    font-size: 24px;
  }
  
  .interaction-card {
    flex-direction: column;
  text-align: center; 
    gap: 16px;
    padding: 24px;
  }
}

@media (max-width: 480px) {
  .pets-title {
    font-size: 24px;
  }
  
  .avatar-circle {
    width: 80px;
    height: 80px;
  }
  
  .pet-icon {
    font-size: 32px;
  }
  
  .pet-name {
    font-size: 20px;
  }
  
  .stat-value {
    font-size: 20px;
  }
}
</style> 
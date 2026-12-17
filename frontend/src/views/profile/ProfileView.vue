<template>
  <div class="profile-page-container">
    <h1 class="main-profile-title">个人中心</h1>

    <div class="profile-tabs">
      <div class="tabs-nav">
        <button 
          v-for="tab in tabs" 
          :key="tab.name"
          @click="handleTabClick(tab)"
          :class="['tab-btn', { active: activeTab === tab.name }]"
        >
          <span class="tab-icon">{{ tab.icon }}</span>
          <span class="tab-label">{{ tab.label }}</span>
        </button>
      </div>
    </div>

    <div class="tab-content-wrapper">
      <router-view v-slot="{ Component }">
        <transition name="fade-profile-tab" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';

const router = useRouter();
const route = useRoute();

const tabs = [
  { name: 'shelf', label: '我的书架', icon: '书' },
  { name: 'finished', label: '已读书库', icon: '完' },
  { name: 'history', label: '阅读历史', icon: '史' },
  { name: 'mypets', label: '我的宠物', icon: '星' },
  { name: 'myrankings', label: '我的排行', icon: '榜' }
];

const getActiveTabFromRouteName = (routeName) => {
  if (routeName === 'profile-shelf') return 'shelf';
  if (routeName === 'profile-finished') return 'finished';
  if (routeName === 'profile-history') return 'history';
  if (routeName === 'profile-pets') return 'mypets';
  if (routeName === 'profile-myrankings') return 'myrankings';
  return 'shelf'; // Default
};

const activeTab = ref(getActiveTabFromRouteName(route.name));

watch(() => route.name, (newName) => {
  activeTab.value = getActiveTabFromRouteName(newName);
});

const handleTabClick = (tab) => {
  const tabName = tab.name;
  if (tabName === 'shelf') router.push({ name: 'profile-shelf' });
  else if (tabName === 'finished') router.push({ name: 'profile-finished' });
  else if (tabName === 'history') router.push({ name: 'profile-history' });
  else if (tabName === 'mypets') router.push({ name: 'profile-pets' });
  else if (tabName === 'myrankings') router.push({ name: 'profile-myrankings' });
};
</script>

<style scoped>
.profile-page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 120px 40px 80px 40px;
  min-height: 100vh;
}

.main-profile-title {
  text-align: center;
  margin-bottom: 80px;
  color: #222;
  font-size: 28px;
  font-weight: 300;
  letter-spacing: 0.5px;
}

/* 标签导航 */
.profile-tabs {
  margin-bottom: 60px;
}

.tabs-nav {
  display: flex;
  justify-content: center;
  gap: 8px;
  padding: 8px;
  background: #fafafa;
  border-radius: 1px;
  border: 1px solid #f0f0f0;
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 24px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 1px;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 0.3px;
  position: relative;
  min-width: 140px;
  justify-content: center;
}

.tab-btn::before {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 2px;
  background: #000;
  transition: width 0.3s ease;
}

.tab-btn:hover {
  background: #f0f0f0;
  color: #333;
  border-color: #e8e8e8;
}

.tab-btn:hover::before {
  width: 100%;
}

.tab-btn.active {
  background: #000;
  color: #fff;
  border-color: #000;
  font-weight: 400;
}

.tab-btn.active::before {
  width: 100%;
  background: #fff;
}

.tab-icon {
  font-size: 14px;
  font-weight: 400;
  color: inherit;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.tab-btn:hover .tab-icon {
  border-color: #ddd;
  background: #f0f0f0;
}

.tab-btn.active .tab-icon {
  border-color: #fff;
  background: #fff;
  color: #000;
}

.tab-label {
  font-size: 14px;
  font-weight: inherit;
  color: inherit;
  letter-spacing: 0.3px;
  transition: all 0.3s ease;
}

.tab-content-wrapper {
  background: #ffffff;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  min-height: 400px;
  position: relative;
}

.fade-profile-tab-enter-active,
.fade-profile-tab-leave-active {
  transition: opacity 0.3s ease-in-out;
}

.fade-profile-tab-enter-from,
.fade-profile-tab-leave-to {
  opacity: 0;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .profile-page-container {
    padding: 100px 32px 80px 32px;
  }
  
  .tabs-nav {
    gap: 4px;
  }
  
  .tab-btn {
    min-width: 120px;
    padding: 14px 20px;
  }
}

@media (max-width: 768px) {
  .profile-page-container {
    padding: 80px 24px 60px 24px;
  }
  
  .main-profile-title {
    font-size: 24px;
    margin-bottom: 60px;
  }
  
  .tabs-nav {
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
  }
  
  .tab-btn {
    min-width: 100px;
    padding: 12px 16px;
    font-size: 13px;
  }
  
  .tab-icon {
    width: 18px;
    height: 18px;
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .profile-page-container {
    padding: 60px 16px 40px 16px;
  }
  
  .main-profile-title {
    font-size: 20px;
    margin-bottom: 40px;
  }
  
  .tabs-nav {
    flex-direction: column;
    gap: 4px;
  }
  
  .tab-btn {
    width: 100%;
    min-width: auto;
    padding: 14px 20px;
  }
}
</style> 
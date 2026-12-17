<template>
  <el-container v-if="authStore.isAuthenticated" class="main-container">
    <el-header class="app-header">
      <nav class="main-nav">
        <!-- Logo区域 -->
        <div class="nav-brand">
          <router-link to="/" class="brand-link">悦读星球</router-link>
        </div>
        
        <!-- 主导航菜单 -->
        <div class="nav-menu">
          <router-link to="/" class="nav-link" :class="{ active: $route.path === '/' }">
            主页
          </router-link>
          <router-link to="/library" class="nav-link" :class="{ active: $route.path === '/library' }">
            班级书库
          </router-link>
          <router-link to="/leaderboards" class="nav-link" :class="{ active: $route.path === '/leaderboards' }">
            阅读光荣榜
          </router-link>
          <router-link to="/pet-battle" class="nav-link" :class="{ active: $route.path === '/pet-battle' }">
            宠物对战
          </router-link>
          <router-link 
            v-if="isTeacher" 
            to="/manage-classes" 
            class="nav-link" 
            :class="{ active: $route.path === '/manage-classes' }"
          >
            班级管理
          </router-link>
        </div>
        
        <!-- 右侧操作区域 -->
        <div class="nav-actions">
          <!-- 设置按钮 -->
          <button 
            @click="toggleBookCovers" 
            class="settings-btn"
            :title="settings.showBookCovers ? '隐藏封面' : '显示封面'"
          >
            {{ settings.showBookCovers ? '图' : '文' }}
          </button>
          
          <!-- 用户菜单 -->
          <div class="user-menu" @click="toggleUserDropdown" v-click-outside="closeUserDropdown">
            <div class="user-trigger">
              <div class="user-avatar">
                {{ authStore.currentUser?.username?.charAt(0)?.toUpperCase() }}
              </div>
              <span class="username">{{ authStore.currentUser?.username }}</span>
              <span class="dropdown-arrow" :class="{ open: showUserDropdown }">▼</span>
            </div>
            
            <div class="user-dropdown" :class="{ show: showUserDropdown }">
              <router-link to="/profile/shelf" class="dropdown-item" @click="closeUserDropdown">
                <span class="item-icon">用</span>
                <span class="item-text">个人中心</span>
              </router-link>
              <div class="dropdown-divider"></div>
              <button @click="logout" class="dropdown-item logout-btn">
                <span class="item-icon">出</span>
                <span class="item-text">登出</span>
              </button>
            </div>
          </div>
        </div>
      </nav>
    </el-header>
    <el-main class="app-main-content">
      <router-view v-slot="{ Component }">
        <transition name="fade-router" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </el-main>
  </el-container>
  <div v-else class="auth-container"> 
    <router-view /> 
  </div>
</template>

<script setup>
import { useAuthStore } from './store/auth';
import { useSettings } from './store/settings';
import { computed, ref, onMounted } from 'vue';

const authStore = useAuthStore();
const { settings, toggleBookCovers } = useSettings();
const isTeacher = computed(() => authStore.currentUser?.role === 'teacher');
const showUserDropdown = ref(false);

onMounted(() => {
  authStore.initializeAuth();
});

const logout = () => {
  authStore.logout();
  closeUserDropdown();
};

const toggleUserDropdown = () => {
  showUserDropdown.value = !showUserDropdown.value;
};

const closeUserDropdown = () => {
  showUserDropdown.value = false;
};

// 点击外部关闭下拉菜单的指令
const vClickOutside = {
  beforeMount(el, binding) {
    el.clickOutsideEvent = function(event) {
      if (!(el === event.target || el.contains(event.target))) {
        binding.value();
      }
    };
    document.addEventListener('click', el.clickOutsideEvent);
  },
  unmounted(el) {
    document.removeEventListener('click', el.clickOutsideEvent);
  }
};
</script>

<style>
body, html, #app { 
  margin: 0; 
  padding: 0; 
  height: 100%; 
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
}

/* Element Plus 样式覆盖 */
.el-main {
  padding: 0 !important;
  margin: 0 !important;
}

.el-container {
  margin: 0 !important;
  padding: 0 !important;
}

/* 确保所有容器都没有边距 */
* {
  box-sizing: border-box;
}

.main-container { 
  height: 100vh; 
}

.auth-container { 
  width: 100%;
  height: 100vh;
}

/* 主导航栏样式 */
.app-header {
  padding: 0;
  background: #ffffff;
  border-bottom: 1px solid #f0f0f0;
  position: sticky;
  top: 0;
  z-index: 1000;
  height: 60px;
}

.main-nav {
  display: flex;
  align-items: center;
  height: 100%;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 32px;
  position: relative;
}

/* Logo品牌区域 */
.nav-brand {
  margin-right: 60px;
}

.brand-link {
  font-size: 18px;
  font-weight: 300;
  color: #000;
  text-decoration: none;
  letter-spacing: 1px;
  transition: all 0.2s ease;
}

.brand-link:hover {
  color: #333;
}

/* 主导航菜单 */
.nav-menu {
  display: flex;
  align-items: center;
  gap: 40px;
  flex: 1;
}

.nav-link {
  font-size: 14px;
  font-weight: 300;
  color: #666;
  text-decoration: none;
  letter-spacing: 0.3px;
  padding: 8px 0;
  position: relative;
  transition: all 0.2s ease;
}

.nav-link::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 1px;
  background: #000;
  transition: width 0.3s ease;
}

.nav-link:hover {
  color: #333;
}

.nav-link:hover::after {
  width: 100%;
}

.nav-link.active {
  color: #000;
  font-weight: 400;
}

.nav-link.active::after {
  width: 100%;
}

/* 右侧操作区域 */
.nav-actions {
  display: flex;
  align-items: center;
  gap: 24px;
}

/* 设置按钮 */
.settings-btn {
  width: 32px;
  height: 32px;
  border: 1px solid #e8e8e8;
  background: #ffffff;
  color: #666;
  border-radius: 1px;
  font-size: 12px;
  font-weight: 300;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  letter-spacing: 0.3px;
}

.settings-btn:hover {
  background: #f8f8f8;
  color: #333;
  border-color: #ddd;
}

.settings-btn:active {
  background: #000;
  color: #fff;
  border-color: #000;
}

/* 用户菜单 */
.user-menu {
  position: relative;
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px;
  cursor: pointer;
  border-radius: 1px;
  transition: all 0.2s ease;
  border: 1px solid transparent;
}

.user-trigger:hover {
  background: #f8f8f8;
  border-color: #f0f0f0;
}

.user-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #000;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0.5px;
}

.username {
  font-size: 14px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.3px;
}

.dropdown-arrow {
  font-size: 10px;
  color: #999;
  transition: transform 0.2s ease;
}

.dropdown-arrow.open {
  transform: rotate(180deg);
}

/* 用户下拉菜单 */
.user-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  width: 180px;
  background: #ffffff;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  opacity: 0;
  visibility: hidden;
  transform: translateY(-8px);
  transition: all 0.2s ease;
  z-index: 1001;
  margin-top: 8px;
}

.user-dropdown.show {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  color: #666;
  text-decoration: none;
  font-size: 14px;
  font-weight: 300;
  letter-spacing: 0.3px;
  transition: all 0.2s ease;
  border: none;
  background: none;
  width: 100%;
  cursor: pointer;
}

.dropdown-item:hover {
  background: #f8f8f8;
  color: #333;
}

.logout-btn:hover {
  background: #000;
  color: #fff;
}

.item-icon {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 400;
}

.item-text {
  flex: 1;
}

.dropdown-divider {
  height: 1px;
  background: #f0f0f0;
  margin: 4px 0;
}

.app-main-content {
  padding: 0;
  margin: 0;
}

/* Router transition */
.fade-router-enter-active,
.fade-router-leave-active {
  transition: opacity 0.15s ease;
}

.fade-router-enter-from,
.fade-router-leave-to {
  opacity: 0;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .main-nav {
    padding: 0 24px;
  }
  
  .nav-brand {
    margin-right: 40px;
  }
  
  .nav-menu {
    gap: 32px;
  }
  
  .nav-actions {
    gap: 20px;
  }
}

@media (max-width: 768px) {
  .main-nav {
    padding: 0 20px;
  }
  
  .nav-brand {
    margin-right: 24px;
  }
  
  .brand-link {
    font-size: 16px;
  }
  
  .nav-menu {
    gap: 24px;
  }
  
  .nav-link {
    font-size: 13px;
  }
  
  .username {
    display: none;
  }
  
  .user-dropdown {
    width: 160px;
  }
}

@media (max-width: 640px) {
  .main-nav {
    padding: 0 16px;
  }
  
  .nav-brand {
    margin-right: 20px;
  }
  
  .nav-menu {
    gap: 20px;
    overflow-x: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
  }
  
  .nav-menu::-webkit-scrollbar {
    display: none;
  }
  
  .nav-link {
    font-size: 12px;
    white-space: nowrap;
  }
  
  .nav-actions {
    gap: 16px;
  }
  
  .settings-btn {
    width: 28px;
    height: 28px;
    font-size: 11px;
  }
  
  .user-avatar {
    width: 24px;
    height: 24px;
    font-size: 11px;
  }
}
</style> 
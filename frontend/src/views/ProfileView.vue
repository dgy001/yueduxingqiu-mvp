<template>
  <div class="profile">
    <div class="profile-container">
      <aside class="profile-sidebar">
        <nav class="profile-nav">
          <router-link 
            to="/profile/shelf" 
            class="nav-item"
            :class="{ active: $route.path === '/profile/shelf' }"
          >
            <span class="nav-icon">书</span>
            <span class="nav-label">书架</span>
          </router-link>
          <router-link 
            to="/profile/finished" 
            class="nav-item"
            :class="{ active: $route.path === '/profile/finished' }"
          >
            <span class="nav-icon">完</span>
            <span class="nav-label">已完读</span>
          </router-link>
          <router-link 
            to="/profile/history" 
            class="nav-item"
            :class="{ active: $route.path === '/profile/history' }"
          >
            <span class="nav-icon">史</span>
            <span class="nav-label">阅读历史</span>
          </router-link>
          <router-link 
            to="/profile/myrankings" 
            class="nav-item"
            :class="{ active: $route.path === '/profile/myrankings' }"
          >
            <span class="nav-icon">榜</span>
            <span class="nav-label">我的排行</span>
          </router-link>
          <router-link 
            to="/profile/mypets" 
            class="nav-item"
            :class="{ active: $route.path === '/profile/mypets' }"
          >
            <span class="nav-icon">星</span>
            <span class="nav-label">宠物中心</span>
          </router-link>
        </nav>
      </aside>
      
      <main class="profile-main">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
// 极简设计，无需额外依赖
</script>

<style scoped>
.profile {
  max-width: 1200px;
  margin: 0 auto;
  padding: 120px 40px 80px 40px;
  min-height: 100vh;
}

.profile-container {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 80px;
  min-height: calc(100vh - 200px);
}

.profile-sidebar {
  position: sticky;
  top: 140px;
  height: fit-content;
}

.profile-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  text-decoration: none;
  color: #666;
  font-size: 14px;
  font-weight: 300;
  letter-spacing: 0.3px;
  border-radius: 1px;
  transition: all 0.3s ease;
  border: 1px solid transparent;
  position: relative;
  background: #ffffff;
}

.nav-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 0;
  background: #000;
  transition: width 0.3s ease;
}

.nav-item:hover {
  background: #f8f8f8;
  color: #333;
  border-color: #f0f0f0;
  transform: translateX(4px);
}

.nav-item:hover::before {
  width: 2px;
}

.nav-item.active {
  background: #000;
  color: #fff;
  border-color: #000;
  transform: translateX(8px);
}

.nav-item.active::before {
  width: 2px;
  background: #fff;
}

.nav-item.active .nav-icon {
  color: #fff;
}

.nav-item.active .nav-label {
  color: #fff;
  font-weight: 400;
}

.nav-icon {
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

.nav-item:hover .nav-icon {
  border-color: #ddd;
  background: #f0f0f0;
}

.nav-item.active .nav-icon {
  border-color: #fff;
  background: #fff;
  color: #000;
}

.nav-label {
  font-size: 14px;
  font-weight: 300;
  color: inherit;
  letter-spacing: 0.3px;
  transition: all 0.3s ease;
}

.profile-main {
  min-height: 400px;
  position: relative;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .profile {
    padding: 100px 32px 80px 32px;
  }
  
  .profile-container {
    grid-template-columns: 200px 1fr;
    gap: 60px;
  }
  
  .nav-item {
    padding: 14px 18px;
    gap: 14px;
  }
  
  .nav-icon {
    width: 18px;
    height: 18px;
    font-size: 13px;
  }
  
  .nav-label {
    font-size: 13px;
  }
}

@media (max-width: 768px) {
  .profile {
    padding: 100px 24px 80px 24px;
  }
  
  .profile-container {
    grid-template-columns: 1fr;
    gap: 40px;
  }
  
  .profile-sidebar {
    position: static;
    order: 2;
  }
  
  .profile-nav {
    flex-direction: row;
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
    padding: 24px 0;
    border-top: 1px solid #f0f0f0;
    background: #fafafa;
    border-radius: 1px;
  }
  
  .nav-item {
    flex: 1;
    min-width: 120px;
    max-width: 140px;
    justify-content: center;
    padding: 12px 16px;
    gap: 8px;
    transform: none;
  }
  
  .nav-item:hover {
    transform: translateY(-2px);
  }
  
  .nav-item.active {
    transform: translateY(-4px);
  }
  
  .nav-item::before {
    display: none;
  }
  
  .nav-icon {
    width: 16px;
    height: 16px;
    font-size: 12px;
  }
  
  .nav-label {
    font-size: 12px;
  }
}

@media (max-width: 640px) {
  .profile {
    padding: 80px 20px 60px 20px;
  }
  
  .profile-container {
    gap: 32px;
  }
  
  .profile-nav {
    gap: 6px;
    padding: 20px 0;
  }
  
  .nav-item {
    min-width: 100px;
    max-width: 120px;
    padding: 10px 12px;
    gap: 6px;
  }
  
  .nav-icon {
    width: 14px;
    height: 14px;
    font-size: 11px;
  }
  
  .nav-label {
    font-size: 11px;
  }
}

@media (max-width: 480px) {
  .profile {
    padding: 80px 16px 60px 16px;
  }
  
  .profile-container {
    gap: 24px;
  }
  
  .profile-nav {
    gap: 4px;
    padding: 16px 0;
  }
  
  .nav-item {
    min-width: 80px;
    max-width: 100px;
    padding: 8px 10px;
    gap: 4px;
    flex-direction: column;
  }
  
  .nav-icon {
    width: 20px;
    height: 20px;
    font-size: 12px;
    margin-bottom: 2px;
  }
  
  .nav-label {
    font-size: 10px;
    text-align: center;
  }
}
</style> 
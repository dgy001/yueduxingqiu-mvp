<template>
  <div class="isbn-lookup-view">
    <el-card class="header-card" shadow="never">
      <template #header>
        <div class="header-content">
          <h2>添加新书</h2>
          <p>通过ISBN扫描或手动输入来添加书籍到您的书架</p>
        </div>
      </template>
    </el-card>

    <div class="content-container">
      <IsbnLookupForm @book-added-to-shelf="handleBookAdded" />
      
      <div class="quick-actions">
        <el-card shadow="never">
          <template #header>
            <h3>快速操作</h3>
          </template>
          <div class="action-buttons">
            <el-button 
              type="primary" 
              @click="$router.push('/my-shelf')"
              :icon="BookIcon"
              size="large"
            >
              查看我的书架
            </el-button>
            <el-button 
              @click="$router.push('/')"
              :icon="HomeIcon"
              size="large"
            >
              返回首页
            </el-button>
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ElMessage } from 'element-plus';
import { Reading as BookIcon, House as HomeIcon } from '@element-plus/icons-vue';
import IsbnLookupForm from '../components/IsbnLookupForm.vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const handleBookAdded = (book) => {
  ElMessage.success(`《${book.title}》已成功添加到您的书架！`);
  
  // 可以选择自动跳转到书架页面
  setTimeout(() => {
    router.push('/my-shelf');
  }, 1500);
};
</script>

<style scoped>
.isbn-lookup-view {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.header-card {
  margin-bottom: 20px;
}

.header-content h2 {
  margin: 0 0 8px 0;
  color: #303133;
}

.header-content p {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.content-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.quick-actions h3 {
  margin: 0;
  color: #303133;
  font-size: 16px;
}

.action-buttons {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

.action-buttons .el-button {
  flex: 1;
  min-width: 150px;
}

@media (max-width: 768px) {
  .isbn-lookup-view {
    padding: 15px;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .action-buttons .el-button {
    width: 100%;
  }
}
</style> 
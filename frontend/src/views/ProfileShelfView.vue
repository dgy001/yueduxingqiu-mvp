<template>
  <div class="shelf-container">
    <div class="shelf-header">
      <h2>我的书架</h2>
      <p class="shelf-subtitle">记录你的阅读足迹</p>
    </div>

    <div class="shelf-stats">
      <el-row :gutter="20">
        <el-col :span="8">
          <el-card class="stat-card">
            <div class="stat-content">
              <el-icon class="stat-icon" color="#409eff"><Reading /></el-icon>
              <div class="stat-info">
                <div class="stat-number">{{ totalBooks }}</div>
                <div class="stat-label">已读书籍</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="8">
          <el-card class="stat-card">
            <div class="stat-content">
              <el-icon class="stat-icon" color="#67c23a"><Document /></el-icon>
              <div class="stat-info">
                <div class="stat-number">{{ totalPages }}</div>
                <div class="stat-label">总页数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="8">
          <el-card class="stat-card">
            <div class="stat-content">
              <el-icon class="stat-icon" color="#e6a23c"><Calendar /></el-icon>
              <div class="stat-info">
                <div class="stat-number">{{ readingDays }}</div>
                <div class="stat-label">阅读天数</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <div class="shelf-content">
      <el-card>
        <template #header>
          <div class="card-header">
            <span>阅读记录</span>
            <el-button type="primary" @click="refreshRecords">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </template>

        <div v-loading="loading" class="records-container">
          <div v-if="records.length === 0 && !loading" class="empty-state">
            <el-empty description="还没有阅读记录，快去读书吧！" />
          </div>

          <div v-else class="records-grid">
            <div
              v-for="record in records"
              :key="record.id"
              class="record-card"
            >
              <div class="book-cover">
                <img
                  :src="record.cover_image_url || '/default-book-cover.jpg'"
                  :alt="record.title"
                  @error="handleImageError"
                />
              </div>
              <div class="book-info">
                <h3 class="book-title">{{ record.title }}</h3>
                <p class="book-author">{{ record.author }}</p>
                <div class="reading-info">
                  <el-tag type="success" size="small">
                    已读 {{ record.pages_read }} 页
                  </el-tag>
                  <span class="reading-date">
                    {{ formatDate(record.date_recorded) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Reading, Document, Calendar, Refresh } from '@element-plus/icons-vue'
import recordService from '@/services/recordService'

const loading = ref(false)
const records = ref([])

// 计算统计数据
const totalBooks = computed(() => {
  const uniqueBooks = new Set(records.value.map(record => record.book_id))
  return uniqueBooks.size
})

const totalPages = computed(() => {
  return records.value.reduce((total, record) => total + record.pages_read, 0)
})

const readingDays = computed(() => {
  const uniqueDates = new Set(records.value.map(record => 
    new Date(record.date_recorded).toDateString()
  ))
  return uniqueDates.size
})

// 获取阅读记录
const fetchRecords = async () => {
  try {
    loading.value = true
    const response = await recordService.getRecords()
    records.value = response.data
  } catch (error) {
    console.error('获取阅读记录失败:', error)
    ElMessage.error('获取阅读记录失败')
  } finally {
    loading.value = false
  }
}

// 刷新记录
const refreshRecords = () => {
  fetchRecords()
}

// 格式化日期
const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

// 处理图片加载错误
const handleImageError = (event) => {
  event.target.src = '/default-book-cover.jpg'
}

onMounted(() => {
  fetchRecords()
})
</script>

<style scoped>
.shelf-container {
  max-width: 1200px;
  margin: 0 auto;
}

.shelf-header {
  text-align: center;
  margin-bottom: 30px;
}

.shelf-header h2 {
  color: #303133;
  margin-bottom: 10px;
}

.shelf-subtitle {
  color: #909399;
  font-size: 14px;
}

.shelf-stats {
  margin-bottom: 30px;
}

.stat-card {
  text-align: center;
}

.stat-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
}

.stat-icon {
  font-size: 32px;
}

.stat-number {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.records-container {
  min-height: 200px;
}

.empty-state {
  text-align: center;
  padding: 40px 0;
}

.records-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.record-card {
  display: flex;
  padding: 15px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  transition: all 0.3s;
  background: #fafafa;
}

.record-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.book-cover {
  width: 60px;
  height: 80px;
  margin-right: 15px;
  flex-shrink: 0;
}

.book-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.book-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.book-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  margin: 0 0 5px 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.book-author {
  font-size: 14px;
  color: #606266;
  margin: 0 0 10px 0;
}

.reading-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.reading-date {
  font-size: 12px;
  color: #909399;
}
</style> 
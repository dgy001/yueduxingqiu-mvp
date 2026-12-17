<template>
  <div class="profile-shelf-view">
    <div v-if="loadingRecords" class="loading-container">
      <el-skeleton :rows="5" animated />
    </div>

    <el-empty v-else-if="!records.length" description="您的书架空空如也，快去添加阅读记录吧！"></el-empty>

    <div v-else class="bookshelf-grid">
      <el-card 
        v-for="record in records" 
        :key="record.id" 
        class="book-card" 
        shadow="hover"
        :body-style="{ padding: '0px' }"
      >
        <div class="book-cover-wrapper">
          <el-image 
            :src="record.cover_image_url || defaultBookCover" 
            fit="cover" 
            class="book-cover-image"
            lazy
          >
            <template #error>
              <div class="image-slot-error">
                <el-icon><PictureRounded /></el-icon>
                <span>封面加载失败</span>
              </div>
            </template>
             <template #placeholder>
              <div class="image-slot-placeholder">
                <el-icon class="is-loading"><Loading /></el-icon>
              </div>
            </template>
          </el-image>
        </div>
        <div class="book-info">
          <h3 class="book-title" :title="record.book_title">{{ record.book_title }}</h3>
          <p class="book-author" :title="record.book_author || '未知作者'">{{ record.book_author || '未知作者' }}</p>
          <div class="reading-details">
            <p class="detail-item">
              <el-icon><Calendar /></el-icon> 
              <span>{{ formatDate(record.date_recorded) }}</span>
            </p>
            <p v-if="record.pages_read !== null && record.pages_read !== undefined" class="detail-item">
              <el-icon><Memo /></el-icon>
              <span>读至 {{ record.pages_read }} 页</span>
            </p>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../../services/api';
import { ElMessage, ElIcon } from 'element-plus';
import { Calendar, Memo, PictureRounded, Loading } from '@element-plus/icons-vue';

const records = ref([]);
const loadingRecords = ref(true);
const defaultBookCover = ref('/default-book-cover.svg'); // 更新为SVG文件

const fetchMyRecords = async () => {
  loadingRecords.value = true;
  try {
    const response = await api.get('/records');
    records.value = response.data;
    console.log("My reading records:", records.value);
  } catch (err) {
    console.error("Error fetching my reading records:", err);
    ElMessage.error(err.response?.data?.message || '获取阅读记录失败');
  } finally {
    loadingRecords.value = false;
  }
};

const formatDate = (dateString) => {
  if (!dateString) return '未知日期';
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
};

onMounted(() => {
  fetchMyRecords();
});
</script>

<style scoped>
.profile-shelf-view {
  padding: 0;
}

.loading-container {
  padding: 24px;
}

.bookshelf-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 24px;
}

/* Media queries - 调整卡片最小宽度和列数 */
@media (min-width: 600px) {
  .bookshelf-grid {
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  }
}
@media (min-width: 768px) {
  .bookshelf-grid {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }
}
@media (min-width: 992px) {
  .bookshelf-grid {
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  }
}
@media (min-width: 1200px) {
  .bookshelf-grid {
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  }
}

.book-card {
  background-color: #ffffff;
  border: 1px solid #dadce0;
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: box-shadow 0.28s cubic-bezier(0.4, 0, 0.2, 1), transform 0.2s ease-out;
}

.book-card:hover {
  box-shadow: 0 4px 8px 0 rgba(0,0,0,0.1), 0 6px 20px 0 rgba(0,0,0,0.1);
  transform: translateY(-2px);
}

.book-cover-wrapper {
  width: 100%;
  padding-top: 133.33%; /* 3:4 比例 */
  position: relative;
  background-color: #f1f3f4;
}

.book-cover-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-slot-error, .image-slot-placeholder {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  background-color: #e8eaed;
  color: #5f6368;
  font-size: 13px;
}
.image-slot-error .el-icon, .image-slot-placeholder .el-icon {
  font-size: 32px;
  margin-bottom: 8px;
  color: #bdc1c6;
}

.book-info {
  padding: 16px;
  flex-grow: 1;
  display: flex;
  flex-direction: column;
}

.book-title {
  font-size: 15px;
  font-weight: 500;
  color: #202124;
  line-height: 1.35;
  margin: 0 0 4px 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;  
  overflow: hidden;
  text-overflow: ellipsis;
  min-height: calc(1.35em * 2);
}

.book-author {
  font-size: 13px;
  color: #5f6368;
  margin: 0 0 12px 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.reading-details {
  font-size: 12px;
  color: #5f6368;
  margin-top: auto;
}
.detail-item {
  margin: 4px 0;
  display: flex;
  align-items: center;
}
.detail-item .el-icon {
  margin-right: 6px;
  font-size: 14px;
  color: #70757a;
}
</style> 
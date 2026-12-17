<template>
  <el-card class="book-card-detailed" shadow="hover" :body-style="{ padding: '0px' }">
    <div class="detailed-cover-wrapper">
      <el-image :src="book.cover_image_url || defaultBookCover" fit="cover" class="detailed-cover-image" lazy>
         <template #error><div class="image-slot image-slot-error"><el-icon><PictureRounded /></el-icon></div></template>
         <template #placeholder><div class="image-slot image-slot-placeholder"><el-icon class="is-loading"><Loading /></el-icon></div></template>
      </el-image>
    </div>
    <div class="detailed-book-info">
      <h3 class="detailed-book-title" :title="book.title">{{ book.title }}</h3>
      <p class="detailed-book-author" :title="book.author || '未知'">{{ book.author || '未知作者' }}</p>
      <el-progress 
        v-if="book.total_pages && book.total_pages > 0"
        :percentage="calculateProgress(book.current_page, book.total_pages)" 
        :stroke-width="8"
        :format="(perc) => `${perc}% (${book.current_page}/${book.total_pages})`"
        style="margin-bottom: 8px;"
       />
       <p v-else class="book-progress-unavailable-small">进度 (总页数未知)</p>
      <div class="detailed-actions">
        <el-button type="primary" plain size="small" @click="$emit('check-in', book)">打 卡</el-button>
        <el-button type="success" plain size="small" @click="$emit('finish-read', book)">完 读</el-button>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import { ref } from 'vue';
import { PictureRounded, Loading } from '@element-plus/icons-vue';

const props = defineProps({
  book: { type: Object, required: true }
});
const emit = defineEmits(['check-in', 'finish-read']);
const defaultBookCover = ref('/default-book-cover.svg');

const calculateProgress = (current, total) => {
  return (total && total > 0 && current >=0) ? parseFloat(((current / total) * 100).toFixed(1)) : 0;
};
</script>

<style scoped>
/* Styles very similar to those in MyReadingShelfView/ProfileShelfView for cards */
.book-card-detailed {
    background-color: #ffffff; border: 1px solid #e0e6ed; border-radius: 8px;
    overflow: hidden; display: flex; flex-direction: column;
    transition: box-shadow 0.2s ease-out, transform 0.2s ease-out;
}
.book-card-detailed:hover { box-shadow: 0 5px 15px rgba(0,0,0,0.08); transform: translateY(-2px); }

.detailed-cover-wrapper { width: 100%; padding-top: 133.33%; position: relative; background-color: #f5f7fa; }
.detailed-cover-image { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; }
.image-slot { 
    display: flex; flex-direction: column; justify-content: center; align-items: center;
    width: 100%; height: 100%; background-color: #f5f7fa; color: #909399; font-size: 12px;
}
.image-slot .el-icon { font-size: 24px; margin-bottom: 8px; }

.detailed-book-info { padding: 12px; flex-grow: 1; display: flex; flex-direction: column; }
.detailed-book-title { 
    font-size: 0.9em; font-weight: 500; margin: 0 0 4px 0; display: -webkit-box; 
    -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; 
    text-overflow: ellipsis; min-height: 2.6em; line-height: 1.3; 
}
.detailed-book-author { 
    font-size: 0.8em; color: #5f6368; margin: 0 0 8px 0; 
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.book-progress-unavailable-small {font-size:0.75em; color:#a8abb2; margin-bottom:8px;}
.detailed-actions { margin-top: auto; padding-top: 8px; display:flex; justify-content: space-between; }
.detailed-actions .el-button { flex-grow: 1; }
.detailed-actions .el-button + .el-button { margin-left: 8px;}
</style> 
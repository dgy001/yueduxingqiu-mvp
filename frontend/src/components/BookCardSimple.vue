<template>
  <el-card class="book-card-simple" shadow="hover" :body-style="{ padding: '0px' }" @click="$emit('card-click', book)">
    <el-image :src="book.cover_image_url || defaultBookCover" fit="cover" class="simple-cover-image" lazy>
        <template #error><div class="simple-image-slot image-slot-error"><el-icon><PictureRounded /></el-icon></div></template>
        <template #placeholder><div class="simple-image-slot image-slot-placeholder"><el-icon class="is-loading"><Loading /></el-icon></div></template>
    </el-image>
    <div class="simple-book-info">
      <p class="simple-book-title" :title="book.title">{{ book.title }}</p>
      <!-- Optional: Add author or last read date if space permits -->
    </div>
  </el-card>
</template>

<script setup>
import { ref } from 'vue';
import { PictureRounded, Loading } from '@element-plus/icons-vue';

const props = defineProps({
  book: { type: Object, required: true }
});
const emit = defineEmits(['card-click']);
const defaultBookCover = ref('/default-book-cover.svg');
</script>

<style scoped>
.book-card-simple {
  width: 130px; /* Fixed width for horizontal scroll items */
  flex-shrink: 0; /* Prevent shrinking in flex container */
  border-radius: 6px;
  cursor: pointer;
  transition: transform 0.2s ease-out;
}
.book-card-simple:hover {
    transform: translateY(-3px);
}
.simple-cover-image {
  width: 100%;
  height: 170px; /* Adjust height for desired aspect ratio */
  display: block;
  border-top-left-radius: 6px;
  border-top-right-radius: 6px;
}
.simple-image-slot { /* Common styles for placeholder/error */
    display: flex; flex-direction: column; justify-content: center; align-items: center;
    width: 100%; height: 100%; background-color: #f5f7fa; color: #909399; font-size: 12px;
}
.simple-image-slot .el-icon { font-size: 24px; margin-bottom: 8px; }

.simple-book-info {
  padding: 8px 10px;
  text-align: center;
}
.simple-book-title {
  font-size: 0.85em;
  color: #303133;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style> 
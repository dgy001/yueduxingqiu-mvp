<template>
  <el-card class="pet-display-card" shadow="hover">
    <template #header>
      <div class="card-header">
        <span>我的阅读宠物</span>
      </div>
    </template>
    <div v-if="loading" v-loading="loading" style="min-height: 100px;"></div>
    <div v-else-if="pet">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="宠物昵称">{{ pet.name }}</el-descriptions-item>
        <el-descriptions-item label="宠物类型">{{ pet.type }}</el-descriptions-item>
        <el-descriptions-item label="等级">
          <el-tag type="success">Lv. {{ pet.level }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="经验值">
          <el-progress 
            :text-inside="true" 
            :stroke-width="20" 
            :percentage="experiencePercentage" 
            status="success"
          />
          <span>{{ pet.experience_points }} / {{ pet.xp_needed_for_next_level }} XP</span>
        </el-descriptions-item>
      </el-descriptions>
      <!-- Add pet image/animation later -->
    </div>
    <el-empty v-else-if="!initializationAttempted" description="正在召唤你的宠物..."></el-empty>
    <!-- If no pet and initialization not shown on dashboard, this part might not be needed here -->
  </el-card>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  pet: Object,
  loading: Boolean,
  initializationAttempted: Boolean // To differentiate between loading and truly no pet yet
});

const experiencePercentage = computed(() => {
  if (props.pet && props.pet.xp_needed_for_next_level > 0) {
    return Math.min(100, (props.pet.experience_points / props.pet.xp_needed_for_next_level) * 100);
  }
  return 0;
});
</script>

<style scoped>
.pet-display-card {
  margin-bottom: 20px;
}
.card-header {
  font-weight: bold;
}
</style> 
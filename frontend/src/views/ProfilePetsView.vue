<template>
  <div class="pets-container">
    <div class="pets-header">
      <h2>我的宠物</h2>
      <p class="pets-subtitle">通过阅读来照顾你的虚拟宠物</p>
    </div>

    <div v-loading="loading" class="pets-content">
      <div v-if="pets.length === 0 && !loading" class="empty-state">
        <el-empty description="还没有宠物，快去阅读获得你的第一只宠物吧！">
          <el-button type="primary" @click="$router.push('/books')">
            去阅读
          </el-button>
        </el-empty>
      </div>

      <div v-else class="pets-grid">
        <el-card
          v-for="pet in pets"
          :key="pet.id"
          class="pet-card"
          :class="{ 'active-pet': pet.is_active }"
        >
          <div class="pet-avatar">
            <img :src="pet.image_url" :alt="pet.name" />
            <div v-if="pet.is_active" class="active-badge">
              <el-tag type="success" size="small">当前宠物</el-tag>
            </div>
          </div>
          
          <div class="pet-info">
            <h3 class="pet-name">{{ pet.name }}</h3>
            <p class="pet-type">{{ pet.type }}</p>
            
            <div class="pet-stats">
              <div class="stat-item">
                <span class="stat-label">等级</span>
                <span class="stat-value">{{ pet.level }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">经验</span>
                <span class="stat-value">{{ pet.experience }}/{{ getNextLevelExp(pet.level) }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">心情</span>
                <span class="stat-value">{{ getMoodText(pet.mood) }}</span>
              </div>
            </div>

            <div class="pet-progress">
              <div class="progress-label">经验进度</div>
              <el-progress
                :percentage="getExpPercentage(pet)"
                :color="getProgressColor(pet.mood)"
                :stroke-width="8"
              />
            </div>

            <div class="pet-actions">
              <el-button
                v-if="!pet.is_active"
                type="primary"
                size="small"
                @click="setActivePet(pet.id)"
              >
                设为当前宠物
              </el-button>
              <el-button
                type="success"
                size="small"
                @click="feedPet(pet.id)"
                :disabled="pet.mood >= 100"
              >
                喂食 (消耗1星星)
              </el-button>
            </div>
          </div>
        </el-card>
      </div>
    </div>

    <div class="pets-tips">
      <el-card>
        <template #header>
          <span>宠物小贴士</span>
        </template>
        <ul class="tips-list">
          <li>通过阅读书籍可以获得经验值，让宠物升级</li>
          <li>使用星星积分可以喂食宠物，提升宠物心情</li>
          <li>心情好的宠物会给你带来更多的阅读奖励</li>
          <li>达到一定等级可以解锁新的宠物类型</li>
        </ul>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import petService from '@/services/petService'

const loading = ref(false)
const pets = ref([])

// 获取宠物列表
const fetchPets = async () => {
  try {
    loading.value = true
    const response = await petService.getPets()
    pets.value = response.data
  } catch (error) {
    console.error('获取宠物列表失败:', error)
    ElMessage.error('获取宠物列表失败')
  } finally {
    loading.value = false
  }
}

// 设置当前宠物
const setActivePet = async (petId) => {
  try {
    await petService.setActivePet(petId)
    ElMessage.success('设置成功')
    fetchPets()
  } catch (error) {
    console.error('设置当前宠物失败:', error)
    ElMessage.error('设置当前宠物失败')
  }
}

// 喂食宠物
const feedPet = async (petId) => {
  try {
    await ElMessageBox.confirm(
      '喂食将消耗1个星星积分，是否继续？',
      '确认喂食',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    await petService.feedPet(petId)
    ElMessage.success('喂食成功，宠物心情提升了！')
    fetchPets()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('喂食失败:', error)
      ElMessage.error('喂食失败')
    }
  }
}

// 获取下一级所需经验
const getNextLevelExp = (level) => {
  return level * 100
}

// 获取经验百分比
const getExpPercentage = (pet) => {
  const nextLevelExp = getNextLevelExp(pet.level)
  return Math.min((pet.experience / nextLevelExp) * 100, 100)
}

// 获取心情文本
const getMoodText = (mood) => {
  if (mood >= 80) return '非常开心'
  if (mood >= 60) return '开心'
  if (mood >= 40) return '一般'
  if (mood >= 20) return '有点沮丧'
  return '很沮丧'
}

// 获取进度条颜色
const getProgressColor = (mood) => {
  if (mood >= 80) return '#67c23a'
  if (mood >= 60) return '#409eff'
  if (mood >= 40) return '#e6a23c'
  return '#f56c6c'
}

onMounted(() => {
  fetchPets()
})
</script>

<style scoped>
.pets-container {
  max-width: 1200px;
  margin: 0 auto;
}

.pets-header {
  text-align: center;
  margin-bottom: 30px;
}

.pets-header h2 {
  color: #303133;
  margin-bottom: 10px;
}

.pets-subtitle {
  color: #909399;
  font-size: 14px;
}

.pets-content {
  margin-bottom: 30px;
}

.empty-state {
  text-align: center;
  padding: 60px 0;
}

.pets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
}

.pet-card {
  transition: all 0.3s;
}

.pet-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
}

.active-pet {
  border: 2px solid #409eff;
}

.pet-avatar {
  text-align: center;
  position: relative;
  margin-bottom: 15px;
}

.pet-avatar img {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.active-badge {
  position: absolute;
  top: -5px;
  right: 50%;
  transform: translateX(50%);
}

.pet-info {
  text-align: center;
}

.pet-name {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  margin: 0 0 5px 0;
}

.pet-type {
  color: #909399;
  font-size: 14px;
  margin: 0 0 15px 0;
}

.pet-stats {
  display: flex;
  justify-content: space-around;
  margin-bottom: 15px;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 8px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  display: block;
  font-size: 12px;
  color: #909399;
  margin-bottom: 5px;
}

.stat-value {
  font-size: 14px;
  font-weight: bold;
  color: #303133;
}

.pet-progress {
  margin-bottom: 15px;
}

.progress-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 5px;
}

.pet-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
}

.pets-tips {
  margin-top: 30px;
}

.tips-list {
  margin: 0;
  padding-left: 20px;
  color: #606266;
}

.tips-list li {
  margin-bottom: 8px;
  line-height: 1.5;
}
</style> 
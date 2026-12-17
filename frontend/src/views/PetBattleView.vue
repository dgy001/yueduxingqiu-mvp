<template>
  <div class="pet-battle-container">
    <!-- 匹配界面 -->
    <div v-if="!currentBattle" class="matchmaking-section">
      <h1>宠物对战</h1>
      
      <div v-if="!isMatchmaking" class="battle-lobby">
        <div class="battle-stats">
          <div class="stat-card">
            <el-icon><User /></el-icon>
            <div class="stat-info">
              <div class="stat-value">{{ matchmakingStatus.waitingPlayers }}</div>
              <div class="stat-label">等待中的玩家</div>
            </div>
          </div>
          <div class="stat-card">
            <el-icon><Trophy /></el-icon>
            <div class="stat-info">
              <div class="stat-value">{{ matchmakingStatus.activeBattles }}</div>
              <div class="stat-label">进行中的战斗</div>
            </div>
          </div>
        </div>

        <div v-if="myPet" class="my-pet-preview">
          <h3>我的宠物</h3>
          <div class="pet-card">
            <div class="pet-avatar">
              {{ getPetEmoji(myPet.type) }}
            </div>
            <div class="pet-details">
              <h4>{{ myPet.name }}</h4>
              <p>等级 {{ myPet.level }} · 经验 {{ myPet.experience_points }}</p>
              <div class="pet-stats-preview">
                <span>HP: {{ calculateHP(myPet) }}</span>
                <span>攻击: {{ calculateAttack(myPet) }}</span>
                <span>防御: {{ calculateDefense(myPet) }}</span>
              </div>
            </div>
          </div>
        </div>

        <el-button 
          type="primary" 
          size="large" 
          @click="startMatchmaking"
          :disabled="!myPet"
        >
          开始匹配
        </el-button>
      </div>

      <div v-else class="matchmaking-progress">
        <div class="searching-animation">
          <el-icon class="is-loading"><Loading /></el-icon>
          <h2>正在寻找对手...</h2>
          <p>{{ matchmakingTime }}秒</p>
        </div>
        <el-button @click="cancelMatchmaking">取消匹配</el-button>
      </div>
    </div>

    <!-- 战斗界面 -->
    <div v-else class="battle-arena">
      <!-- 准备阶段 -->
      <div v-if="currentBattle.status === 'preparing'" class="preparing-phase">
        <h2>战斗准备</h2>
        <div class="players-ready">
          <div v-for="(player, playerId) in currentBattle.players" :key="playerId" class="player-ready-status">
            <span>{{ player.petData.name }}</span>
            <el-tag :type="player.isReady ? 'success' : 'info'">
              {{ player.isReady ? '已准备' : '准备中' }}
            </el-tag>
          </div>
        </div>
        <el-button 
          type="primary" 
          @click="playerReady"
          :disabled="isPlayerReady"
        >
          {{ isPlayerReady ? '等待对手...' : '准备战斗' }}
        </el-button>
      </div>

      <!-- 战斗阶段 -->
      <div v-else-if="currentBattle.status === 'ongoing'" class="battle-phase">
        <div class="battle-field">
          <!-- 对手宠物 -->
          <div class="opponent-side">
            <div class="pet-battle-card">
              <div class="pet-name">{{ opponentPet.petData.name }}</div>
              <div class="pet-avatar">{{ getPetEmoji(opponentPet.petData.type) }}</div>
              <div class="pet-hp">
                <el-progress 
                  :percentage="(opponentPet.hp / opponentPet.maxHp) * 100"
                  :stroke-width="10"
                  :color="getHPColor(opponentPet.hp / opponentPet.maxHp)"
                />
                <span class="hp-text">{{ opponentPet.hp }} / {{ opponentPet.maxHp }}</span>
              </div>
            </div>
          </div>

          <!-- 战斗日志 -->
          <div class="battle-log">
            <div v-for="(log, index) in battleLogs" :key="index" class="log-entry">
              {{ log }}
            </div>
          </div>

          <!-- 我的宠物 -->
          <div class="my-side">
            <div class="pet-battle-card">
              <div class="pet-name">{{ myBattlePet.petData.name }}</div>
              <div class="pet-avatar">{{ getPetEmoji(myBattlePet.petData.type) }}</div>
              <div class="pet-hp">
                <el-progress 
                  :percentage="(myBattlePet.hp / myBattlePet.maxHp) * 100"
                  :stroke-width="10"
                  :color="getHPColor(myBattlePet.hp / myBattlePet.maxHp)"
                />
                <span class="hp-text">{{ myBattlePet.hp }} / {{ myBattlePet.maxHp }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 行动按钮 -->
        <div class="battle-actions" v-if="isMyTurn">
          <el-button type="primary" @click="doAttack('normal')">普通攻击</el-button>
          <el-button type="success" @click="doAttack('skill')">技能攻击</el-button>
          <el-button type="danger" @click="doSurrender">投降</el-button>
        </div>
        <div v-else class="waiting-turn">
          <p>等待对手行动...</p>
        </div>
      </div>

      <!-- 战斗结束 -->
      <div v-else-if="currentBattle.status === 'finished'" class="battle-result">
        <h1 v-if="isWinner">胜利！</h1>
        <h1 v-else>战败</h1>
        <p>获得 {{ battleRewards.experience }} 经验值</p>
        <el-button type="primary" @click="leaveBattle">返回大厅</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { User, Trophy, Loading } from '@element-plus/icons-vue';
import { useAuthStore } from '../store/auth';
import battleService from '../services/battleService';

const router = useRouter();
const authStore = useAuthStore();

// 状态
const myPet = ref(null);
const currentBattle = ref(null);
const isMatchmaking = ref(false);
const matchmakingTime = ref(0);
const matchmakingTimer = ref(null);
const matchmakingStatus = ref({ waitingPlayers: 0, activeBattles: 0 });
const battleLogs = ref([]);
const battleRewards = ref({ experience: 0 });

// 计算属性
const isPlayerReady = computed(() => {
  if (!currentBattle.value || !authStore.user) return false;
  return currentBattle.value.players[authStore.user.id]?.isReady || false;
});

const myBattlePet = computed(() => {
  if (!currentBattle.value || !authStore.user) return null;
  return currentBattle.value.players[authStore.user.id];
});

const opponentPet = computed(() => {
  if (!currentBattle.value || !authStore.user) return null;
  const opponentId = Object.keys(currentBattle.value.players).find(id => id != authStore.user.id);
  return currentBattle.value.players[opponentId];
});

const isMyTurn = computed(() => {
  if (!currentBattle.value || !authStore.user) return false;
  return currentBattle.value.currentTurn == authStore.user.id;
});

const isWinner = computed(() => {
  if (!currentBattle.value || !authStore.user) return false;
  return currentBattle.value.winner == authStore.user.id;
});

// 方法
const getPetEmoji = (type) => {
  const emojis = {
    'Dragon': '🐉',
    'Phoenix': '🔥',
    'Unicorn': '🦄',
    'Tiger': '🐅',
    'Fox': '🦊',
    'default': '🐾'
  };
  return emojis[type] || emojis.default;
};

const calculateHP = (pet) => {
  return 100 + (pet.level * 20) + Math.floor(pet.experience_points / 50);
};

const calculateAttack = (pet) => {
  return 20 + (pet.level * 5) + Math.floor(pet.experience_points / 100);
};

const calculateDefense = (pet) => {
  return 10 + (pet.level * 3) + Math.floor(pet.experience_points / 150);
};

const getHPColor = (ratio) => {
  if (ratio > 0.6) return '#67c23a';
  if (ratio > 0.3) return '#e6a23c';
  return '#f56c6c';
};

const updateMatchmakingStatus = async () => {
  try {
    const status = await battleService.getMatchmakingStatus();
    matchmakingStatus.value = status;
  } catch (error) {
    console.error('Failed to update matchmaking status:', error);
  }
};

const startMatchmaking = () => {
  isMatchmaking.value = true;
  matchmakingTime.value = 0;
  battleService.joinMatchmaking();
  
  // 开始计时
  matchmakingTimer.value = setInterval(() => {
    matchmakingTime.value++;
  }, 1000);
};

const cancelMatchmaking = () => {
  isMatchmaking.value = false;
  battleService.leaveMatchmaking();
  
  if (matchmakingTimer.value) {
    clearInterval(matchmakingTimer.value);
    matchmakingTimer.value = null;
  }
};

const playerReady = () => {
  if (currentBattle.value) {
    battleService.playerReady(currentBattle.value.id);
  }
};

const doAttack = (type) => {
  if (currentBattle.value && isMyTurn.value) {
    battleService.attack(currentBattle.value.id, { type });
  }
};

const doSurrender = () => {
  if (currentBattle.value) {
    if (confirm('确定要投降吗？')) {
      battleService.surrender(currentBattle.value.id);
    }
  }
};

const leaveBattle = () => {
  currentBattle.value = null;
  battleLogs.value = [];
  battleRewards.value = { experience: 0 };
};

// 事件处理
const handlePetInfo = (pet) => {
  myPet.value = pet;
};

const handleMatchmakingStarted = () => {
  ElMessage.success('已加入匹配队列');
};

const handleMatchmakingCancelled = () => {
  ElMessage.info('已取消匹配');
};

const handleBattleFound = (battle) => {
  currentBattle.value = battle;
  isMatchmaking.value = false;
  if (matchmakingTimer.value) {
    clearInterval(matchmakingTimer.value);
    matchmakingTimer.value = null;
  }
  ElMessage.success('找到对手！');
};

const handleBattleUpdate = (battle) => {
  currentBattle.value = battle;
};

const handleBattleAction = (data) => {
  currentBattle.value = data.battle;
  const action = data.action;
  
  // 添加战斗日志
  const attackerPet = currentBattle.value.players[action.attacker].petData;
  const defenderPet = currentBattle.value.players[action.defender].petData;
  const actionText = action.action === 'skill' ? '使用技能攻击' : '发动普通攻击';
  battleLogs.value.push(`${attackerPet.name} ${actionText}，造成 ${action.damage} 点伤害！`);
  
  // 限制日志数量
  if (battleLogs.value.length > 10) {
    battleLogs.value.shift();
  }
};

const handleBattleEnded = (data) => {
  currentBattle.value = data.battle;
  battleRewards.value = data.rewards;
  ElMessage({
    message: data.isWinner ? '恭喜获胜！' : '很遗憾，下次加油！',
    type: data.isWinner ? 'success' : 'info'
  });
};

const handleError = (error) => {
  ElMessage.error(error.message || '发生错误');
};

// 生命周期
onMounted(async () => {
  try {
    // 连接到战斗服务器
    await battleService.connect(authStore.token);
    
    // 注册事件监听
    battleService.on('pet-info', handlePetInfo);
    battleService.on('matchmaking-started', handleMatchmakingStarted);
    battleService.on('matchmaking-cancelled', handleMatchmakingCancelled);
    battleService.on('battle-found', handleBattleFound);
    battleService.on('battle-update', handleBattleUpdate);
    battleService.on('battle-action', handleBattleAction);
    battleService.on('battle-ended', handleBattleEnded);
    battleService.on('error', handleError);
    
    // 获取宠物信息
    battleService.getPetInfo();
    
    // 定期更新匹配状态
    updateMatchmakingStatus();
    const statusTimer = setInterval(updateMatchmakingStatus, 5000);
    
    // 清理函数
    onUnmounted(() => {
      clearInterval(statusTimer);
      if (matchmakingTimer.value) {
        clearInterval(matchmakingTimer.value);
      }
      
      // 取消事件监听
      battleService.off('pet-info', handlePetInfo);
      battleService.off('matchmaking-started', handleMatchmakingStarted);
      battleService.off('matchmaking-cancelled', handleMatchmakingCancelled);
      battleService.off('battle-found', handleBattleFound);
      battleService.off('battle-update', handleBattleUpdate);
      battleService.off('battle-action', handleBattleAction);
      battleService.off('battle-ended', handleBattleEnded);
      battleService.off('error', handleError);
      
      // 断开连接
      battleService.disconnect();
    });
  } catch (error) {
    ElMessage.error('连接战斗服务器失败');
    console.error('Connection failed:', error);
  }
});
</script>

<style scoped>
.pet-battle-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

/* 匹配界面样式 */
.matchmaking-section {
  text-align: center;
}

.battle-lobby {
  margin-top: 40px;
}

.battle-stats {
  display: flex;
  justify-content: center;
  gap: 40px;
  margin-bottom: 40px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px 30px;
  background: #f5f7fa;
  border-radius: 10px;
}

.stat-card .el-icon {
  font-size: 40px;
  color: #409eff;
}

.stat-info {
  text-align: left;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.my-pet-preview {
  margin: 40px auto;
  max-width: 400px;
}

.pet-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 20px;
  background: white;
  border: 1px solid #e4e7ed;
  border-radius: 10px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.pet-avatar {
  font-size: 60px;
}

.pet-details h4 {
  margin: 0 0 10px 0;
  font-size: 18px;
}

.pet-details p {
  margin: 0 0 10px 0;
  color: #606266;
}

.pet-stats-preview {
  display: flex;
  gap: 15px;
  font-size: 14px;
  color: #909399;
}

/* 匹配中动画 */
.matchmaking-progress {
  margin-top: 100px;
}

.searching-animation {
  margin-bottom: 30px;
}

.searching-animation .el-icon {
  font-size: 60px;
  color: #409eff;
}

.searching-animation h2 {
  margin: 20px 0 10px 0;
}

/* 战斗界面样式 */
.battle-arena {
  padding: 20px;
}

.preparing-phase {
  text-align: center;
  margin-top: 50px;
}

.players-ready {
  display: flex;
  justify-content: center;
  gap: 40px;
  margin: 30px 0;
}

.player-ready-status {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 战斗场地 */
.battle-field {
  display: grid;
  grid-template-columns: 1fr 300px 1fr;
  gap: 20px;
  margin-bottom: 30px;
}

.pet-battle-card {
  padding: 20px;
  background: white;
  border: 2px solid #e4e7ed;
  border-radius: 10px;
  text-align: center;
}

.pet-name {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 10px;
}

.pet-battle-card .pet-avatar {
  font-size: 80px;
  margin: 20px 0;
}

.pet-hp {
  margin-top: 20px;
}

.hp-text {
  display: block;
  margin-top: 5px;
  font-size: 14px;
  color: #606266;
}

/* 战斗日志 */
.battle-log {
  background: #f5f7fa;
  border-radius: 10px;
  padding: 15px;
  height: 300px;
  overflow-y: auto;
}

.log-entry {
  margin-bottom: 10px;
  padding: 5px 10px;
  background: white;
  border-radius: 5px;
  font-size: 14px;
  color: #606266;
}

/* 行动按钮 */
.battle-actions {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.waiting-turn {
  text-align: center;
  color: #909399;
}

/* 战斗结果 */
.battle-result {
  text-align: center;
  margin-top: 100px;
}

.battle-result h1 {
  font-size: 48px;
  margin-bottom: 20px;
}

.battle-result p {
  font-size: 20px;
  margin-bottom: 30px;
  color: #606266;
}
</style>

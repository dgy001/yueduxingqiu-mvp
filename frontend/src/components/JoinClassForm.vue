<template>
  <el-card class="join-class-card" shadow="hover">
    <template #header>
      <div class="card-header">
        <span>加入班级</span>
      </div>
    </template>
    <el-form @submit.prevent="submitJoinClass" :model="form" label-position="top" ref="joinFormRef">
      <el-form-item 
        label="班级邀请码" 
        prop="invite_code" 
        :rules="[{ required: true, message: '邀请码不能为空', trigger: 'blur' }]"
      >
        <el-input v-model="form.invite_code" placeholder="请输入老师给的邀请码"></el-input>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit" :loading="loading">确认加入</el-button>
      </el-form-item>
    </el-form>
    <div v-if="error" class="error-message">{{ error }}</div>
    <div v-if="successMessage" class="success-message">{{ successMessage }}</div>
  </el-card>
</template>

<script setup>
import { reactive, ref } from 'vue';
import api from '../services/api';
import { useAuthStore } from '../store/auth';

const emit = defineEmits(['class-joined']);
const authStore = useAuthStore();

const form = reactive({
  invite_code: '',
});
const joinFormRef = ref(null);
const loading = ref(false);
const error = ref(null);
const successMessage = ref('');

const submitJoinClass = async () => {
  if (!joinFormRef.value) return;
  await joinFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true;
      error.value = null;
      successMessage.value = '';
      try {
        const response = await api.post('/classes/join', form);
        successMessage.value = response.data.message;
        authStore.updateUserClass(response.data.classId); // Update user's class_id in store
        emit('class-joined', response.data.classId);
        setTimeout(() => {
            successMessage.value = ''; // Clear message
            form.invite_code = ''; // Clear form
        }, 3000);
      } catch (err) {
        error.value = err.response?.data?.message || '加入班级失败，请检查邀请码或联系老师。';
        console.error("Join class error:", err);
      } finally {
        loading.value = false;
      }
    }
  });
};
</script>

<style scoped>
.join-class-card {
  margin-top: 20px;
}
.error-message {
  color: red;
  margin-top: 10px;
}
.success-message {
  color: green;
  margin-top: 10px;
}
</style> 
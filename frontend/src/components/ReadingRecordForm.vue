<template>
  <!-- This form is now simpler as book info comes from ISBN lookup -->
  <el-form @submit.prevent="submitRecord" :model="recordForm" label-position="top" ref="recordFormRef">
    <div v-if="bookTitleProp" style="margin-bottom: 10px;">
      正在为书籍: <strong>《{{ bookTitleProp }}》</strong> 添加阅读记录。
    </div>
    <el-form-item label="阅读页数 (可选)">
      <el-input-number v-model="recordForm.pages_read" :min="0" placeholder="页数" style="width:100%" />
    </el-form-item>
    <!-- Date recorded can be added if needed, backend defaults to today -->
    <el-form-item>
      <el-button type="primary" native-type="submit" :loading="loading" style="width:100%">确认添加阅读条目</el-button>
    </el-form-item>
    <div v-if="error" class="error-message">{{ error }}</div>
    <div v-if="successMessage" class="success-message">{{ successMessage }}</div>
  </el-form>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';
import api from '../services/api';
import { ElMessage } from 'element-plus';


const props = defineProps({
  bookIdProp: { // This will be the ID from our local 'books' table
    type: Number,
    required: true
  },
  bookTitleProp: { // For display purposes
    type: String,
    default: ''
  }
});

const emit = defineEmits(['record-added']);

const recordForm = reactive({
  book_id: props.bookIdProp,
  pages_read: null,
});
const recordFormRef = ref(null);
const loading = ref(false);
const error = ref(null);
const successMessage = ref('');


// Watch for prop changes to update form's book_id
watch(() => props.bookIdProp, (newBookId) => {
  recordForm.book_id = newBookId;
  // Reset other fields when the book context changes
  recordForm.pages_read = null; 
  error.value = null;
  successMessage.value = '';
});


const submitRecord = async () => {
  if (!recordForm.book_id) {
    error.value = "错误：未指定书籍ID。"; // Should not happen if prop is passed
    return;
  }
  loading.value = true;
  error.value = null;
  successMessage.value = '';

  try {
    const payload = {
        book_id: recordForm.book_id,
        pages_read: recordForm.pages_read
    };
    const response = await api.post('/records', payload);
    // ElMessage.success(`为《${props.bookTitleProp}》添加记录成功! ${response.data.message.includes("Pet") ? response.data.message.split('! ')[1] : ''}`);
    ElMessage.success(response.data.message); // Backend now combines messages
    emit('record-added', response.data);
    // Clear pages_read for next entry for the same book if desired, or parent will clear context
    recordForm.pages_read = null; 
  } catch (err) {
    error.value = err.response?.data?.message || '添加记录失败';
    console.error("Add record error:", err);
  } finally {
    loading.value = false;
  }
};

// Method to be called by parent to reset form (e.g. when ISBN lookup changes book)
const resetFormExternal = () => {
    recordForm.pages_read = null;
    error.value = null;
    successMessage.value = '';
    if(recordFormRef.value) recordFormRef.value.resetFields(['pages_read']); // Reset validation too
};

defineExpose({ resetFormExternal }); // Expose method to parent

</script>

<style scoped>
.error-message { color: red; margin-top: 10px; }
.success-message { color: green; margin-top: 10px; }
</style> 
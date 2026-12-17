<template>
  <div class="manage-classes-view">
    <h2>班级管理 (教师)</h2>

    <el-card shadow="hover" style="margin-bottom: 20px;">
      <template #header>创建新班级</template>
      <el-form @submit.prevent="createClass" :model="newClassForm" label-width="100px" ref="createClassFormRef">
        <el-form-item label="班级名称" prop="name" :rules="[{ required: true, message: '班级名称不能为空', trigger: 'blur' }]">
          <el-input v-model="newClassForm.name" placeholder="例如：三年级一班"></el-input>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" native-type="submit" :loading="creatingClass">创建班级</el-button>
        </el-form-item>
      </el-form>
      <div v-if="createClassError" class="error-message">{{ createClassError }}</div>
    </el-card>

    <h3>我管理的班级</h3>
    <div v-if="loadingManagedClasses" v-loading="true" style="min-height: 100px;"></div>
    <el-collapse v-model="activeCollapseClass" v-else-if="managedClasses.length > 0" accordion>
      <el-collapse-item 
        v-for="cls in managedClasses" 
        :key="cls.id" 
        :title="`${cls.name} (邀请码: ${cls.invite_code})`" 
        :name="cls.id.toString()"
      >
        <h4>班级学生列表</h4>
        <div v-if="loadingStudents[cls.id]" v-loading="true" style="min-height: 50px;"></div>
        <el-table :data="studentsInClass[cls.id]" v-else-if="studentsInClass[cls.id]?.length > 0" size="small">
          <el-table-column prop="username" label="学生用户名"></el-table-column>
          <el-table-column label="加入平台时间">
            <template #default="scope">{{ formatDate(scope.row.joined_platform_at) }}</template>
          </el-table-column>
          <!-- Add actions like remove student later -->
        </el-table>
        <el-empty v-else description="该班级暂无学生" :image-size="50"></el-empty>
      </el-collapse-item>
    </el-collapse>
    <el-empty v-else description="您还没有创建任何班级"></el-empty>
     <div v-if="fetchManagedError" class="error-message">{{ fetchManagedError }}</div>

  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import api from '../services/api';
import { ElMessage } from 'element-plus';

const newClassForm = reactive({ name: '' });
const createClassFormRef = ref(null);
const creatingClass = ref(false);
const createClassError = ref(null);

const managedClasses = ref([]);
const loadingManagedClasses = ref(true);
const fetchManagedError = ref(null);

const activeCollapseClass = ref(null); // To store the ID of the currently open class
const studentsInClass = reactive({}); // Store students for each class_id: { classId1: [...], classId2: [...] }
const loadingStudents = reactive({}); // Store loading state for students of each class

const fetchManagedClasses = async () => {
  loadingManagedClasses.value = true;
  fetchManagedError.value = null;
  try {
    const response = await api.get('/classes/managed');
    managedClasses.value = response.data;
  } catch (err) {
    fetchManagedError.value = err.response?.data?.message || '获取管理的班级列表失败';
    console.error("Fetch managed classes error:", err);
  } finally {
    loadingManagedClasses.value = false;
  }
};

const createClass = async () => {
  if (!createClassFormRef.value) return;
  await createClassFormRef.value.validate(async (valid) => {
    if (valid) {
      creatingClass.value = true;
      createClassError.value = null;
      try {
        const response = await api.post('/classes', newClassForm);
        ElMessage.success(`班级 "${response.data.class.name}" 创建成功！邀请码: ${response.data.class.invite_code}`);
        newClassForm.name = ''; // Clear form
        fetchManagedClasses(); // Refresh list
      } catch (err) {
        createClassError.value = err.response?.data?.message || '创建班级失败';
        console.error("Create class error:", err);
      } finally {
        creatingClass.value = false;
      }
    }
  });
};

const fetchStudentsForClass = async (classId) => {
  if (!classId || studentsInClass[classId]) return; // Don't fetch if no ID or already fetched (simple cache)
  loadingStudents[classId] = true;
  try {
    const response = await api.get(`/classes/${classId}/students`);
    studentsInClass[classId] = response.data;
  } catch (err) {
    console.error(`Error fetching students for class ${classId}:`, err);
    ElMessage.error(`获取班级 ${classId} 学生列表失败`);
    studentsInClass[classId] = []; // Ensure it's an array on error
  } finally {
    loadingStudents[classId] = false;
  }
};

// Watch for when a collapse item is opened to fetch its students
watch(activeCollapseClass, (newClassId) => {
  if (newClassId) {
    fetchStudentsForClass(newClassId);
  }
});


const formatDate = (dateString) => {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString();
};

onMounted(() => {
  fetchManagedClasses();
});
</script>

<style scoped>
.manage-classes-view {
  padding: 20px;
}
.error-message {
  color: red;
  margin-top: 10px;
}
</style> 
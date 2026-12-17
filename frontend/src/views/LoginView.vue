<template>
  <div class="login">
    <div class="login-container">
      <div class="login-header">
        <h1 class="login-title">欢迎回来</h1>
        <p class="login-subtitle">继续您的阅读之旅</p>
      </div>
      
      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label class="form-label">用户名</label>
          <input 
            v-model="form.username" 
            type="text" 
            class="form-input"
            placeholder="输入用户名"
            required
          />
        </div>
        
        <div class="form-group">
          <label class="form-label">密码</label>
          <input 
            v-model="form.password" 
            type="password" 
            class="form-input"
            placeholder="输入密码"
            required
          />
        </div>
        
        <div v-if="$route.query.registered" class="success-message">
          注册成功，请登录
        </div>
        
      <div v-if="authStore.error" class="error-message">
        {{ authStore.error }}
      </div>
        
        <button 
          type="submit" 
          class="submit-btn"
          :disabled="authStore.loading"
        >
          {{ authStore.loading ? '登录中...' : '登录' }}
        </button>
        
      <div class="register-link">
          没有账户？<router-link to="/register" class="link">立即注册</router-link>
        </div>
      </form>
      </div>
      </div>
</template>

<script setup>
import { reactive } from 'vue';
import { useAuthStore } from '../store/auth';

const authStore = useAuthStore();

const form = reactive({
  username: '',
  password: '',
});

const handleLogin = () => {
  authStore.login(form);
};
</script>

<style scoped>
.login {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  padding: 48px 24px;
}

.login-container {
  width: 100%;
  max-width: 400px;
  text-align: center;
}

.login-header {
  margin-bottom: 80px;
}

.login-title {
  margin: 0 0 24px 0;
  font-size: 32px;
  font-weight: 200;
  color: #333;
  letter-spacing: 1px;
  line-height: 1.2;
}

.login-subtitle {
  margin: 0;
  font-size: 16px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 48px;
}

.form-group {
  position: relative;
}

.form-label {
  display: block;
  margin-bottom: 16px;
  font-size: 14px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
  text-align: left;
}

.form-input {
  width: 100%;
  padding: 20px 0;
  border: none;
  border-bottom: 1px solid #e8e8e8;
  background: transparent;
  font-size: 16px;
  font-weight: 300;
  color: #333;
  text-align: center;
  letter-spacing: 0.5px;
  transition: all 0.3s ease;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-bottom-color: #333;
}

.form-input::placeholder {
  color: #ccc;
  font-weight: 300;
  letter-spacing: 0.3px;
}

.success-message {
  margin: -32px 0 0 0;
  font-size: 12px;
  font-weight: 300;
  color: #666;
  letter-spacing: 0.3px;
  text-align: center;
}

.error-message {
  margin: -32px 0 0 0;
  font-size: 12px;
  font-weight: 300;
  color: #999;
  letter-spacing: 0.3px;
  text-align: center;
}

.submit-btn {
  padding: 20px 48px;
  border: 1px solid #e8e8e8;
  border-radius: 1px;
  background: transparent;
  font-size: 14px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: 32px;
}

.submit-btn:hover:not(:disabled) {
  background: #333;
  color: white;
  border-color: #333;
  transform: translateY(-1px);
}

.submit-btn:disabled {
  background: #f8f8f8;
  color: #ccc;
  border-color: #f0f0f0;
  cursor: not-allowed;
  transform: none;
}

.register-link {
  margin-top: 64px;
  font-size: 14px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
}

.link {
  color: #333;
  text-decoration: none;
  font-weight: 300;
  letter-spacing: 0.3px;
  margin-left: 8px;
  transition: all 0.3s ease;
  border-bottom: 1px solid transparent;
}

.link:hover {
  border-bottom-color: #333;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .login {
    padding: 32px 16px;
  }
  
  .login-container {
    max-width: 320px;
  }
  
  .login-header {
    margin-bottom: 60px;
  }
  
  .login-title {
    font-size: 28px;
    margin-bottom: 20px;
  }
  
  .login-subtitle {
    font-size: 14px;
  }
  
  .login-form {
    gap: 36px;
  }
  
  .form-input {
    padding: 16px 0;
    font-size: 15px;
  }
  
  .submit-btn {
    padding: 16px 40px;
    font-size: 13px;
    margin-top: 24px;
  }
  
  .register-link {
    margin-top: 48px;
    font-size: 13px;
  }
}

@media (max-width: 480px) {
  .login {
    padding: 24px 12px;
  }
  
  .login-container {
    max-width: 280px;
  }
  
  .login-title {
    font-size: 24px;
  }
  
  .login-form {
    gap: 32px;
  }
  
  .form-input {
    padding: 14px 0;
    font-size: 14px;
  }
  
  .submit-btn {
    padding: 14px 32px;
    font-size: 12px;
  }
}
</style> 
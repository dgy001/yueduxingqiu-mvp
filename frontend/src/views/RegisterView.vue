<template>
  <div class="register">
    <div class="register-container">
      <div class="register-header">
        <h1 class="register-title">加入我们</h1>
        <p class="register-subtitle">开启您的阅读之旅</p>
        <div class="header-divider"></div>
      </div>
      
      <form @submit.prevent="handleRegister" class="register-form">
        <div class="form-group">
          <label class="form-label">用户名</label>
          <div class="input-wrapper">
            <input 
              v-model="form.username" 
              type="text" 
              class="form-input"
              placeholder="请输入用户名"
              required
              :class="{ 'has-value': form.username }"
            />
            <div class="input-underline"></div>
          </div>
        </div>
        
        <div class="form-group">
          <label class="form-label">密码</label>
          <div class="input-wrapper">
            <input 
              v-model="form.password" 
              type="password" 
              class="form-input"
              placeholder="请输入密码"
              required
              :class="{ 'has-value': form.password }"
            />
            <div class="input-underline"></div>
          </div>
          <div v-if="form.password" class="password-hint">
            {{ getPasswordStrengthText() }}
          </div>
        </div>
        
        <div class="form-group">
          <label class="form-label">确认密码</label>
          <div class="input-wrapper">
            <input 
              v-model="form.confirmPassword" 
              type="password" 
              class="form-input"
              placeholder="请再次输入密码"
              required
              :class="{ 
                'has-value': form.confirmPassword,
                'error': passwordMismatch && form.confirmPassword
              }"
            />
            <div class="input-underline"></div>
          </div>
        </div>
        
        <div class="message-area">
          <div v-if="passwordMismatch && form.confirmPassword" class="error-message">
            密码不匹配，请检查
      </div>
          
      <div v-if="authStore.error" class="error-message">
        {{ authStore.error }}
      </div>
        </div>
        
        <button 
          type="submit" 
          class="submit-btn"
          :disabled="authStore.loading || passwordMismatch || !isFormValid"
          :class="{ 'loading': authStore.loading }"
        >
          <span v-if="!authStore.loading">注册</span>
          <span v-else class="loading-text">
            <span class="loading-dot"></span>
            注册中
          </span>
        </button>
        
      <div class="login-link">
          <span class="link-text">已有账户？</span>
          <router-link to="/login" class="link">立即登录</router-link>
        </div>
      </form>
    </div>
      </div>
</template>

<script setup>
import { reactive, computed } from 'vue';
import { useAuthStore } from '../store/auth';

const authStore = useAuthStore();

const form = reactive({
  username: '',
  password: '',
  confirmPassword: '',
});

const passwordMismatch = computed(() => 
  form.password && form.confirmPassword && form.password !== form.confirmPassword
);

const isFormValid = computed(() => 
  form.username.trim() && 
  form.password && 
  form.confirmPassword && 
  !passwordMismatch.value
);

const getPasswordStrengthText = () => {
  const password = form.password;
  if (password.length < 6) return '密码长度至少6位';
  if (password.length >= 8 && /[A-Za-z]/.test(password) && /[0-9]/.test(password)) {
    return '密码强度良好';
  }
  return '建议包含字母和数字';
};

const handleRegister = () => {
  if (passwordMismatch.value || !isFormValid.value) {
    return;
  }
  authStore.register({ 
    username: form.username.trim(), 
    password: form.password 
  });
};
</script>

<style scoped>
.register {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  padding: 48px 24px;
}

.register-container {
  width: 100%;
  max-width: 420px;
  text-align: center;
}

.register-header {
  margin-bottom: 88px;
}

.register-title {
  margin: 0 0 20px 0;
  font-size: 36px;
  font-weight: 200;
  color: #222;
  letter-spacing: 1.2px;
  line-height: 1.1;
}

.register-subtitle {
  margin: 0 0 32px 0;
  font-size: 15px;
  font-weight: 300;
  color: #777;
  letter-spacing: 0.4px;
}

.header-divider {
  width: 48px;
  height: 1px;
  background: #e0e0e0;
  margin: 0 auto;
}

.register-form {
  display: flex;
  flex-direction: column;
  gap: 52px;
}

.form-group {
  position: relative;
}

.form-label {
  display: block;
  margin-bottom: 18px;
  font-size: 13px;
  font-weight: 300;
  color: #555;
  letter-spacing: 0.4px;
  text-align: left;
  text-transform: uppercase;
}

.input-wrapper {
  position: relative;
}

.form-input {
  width: 100%;
  padding: 22px 0;
  border: none;
  border-bottom: 1px solid #e8e8e8;
  background: transparent;
  font-size: 16px;
  font-weight: 300;
  color: #333;
  text-align: center;
  letter-spacing: 0.6px;
  transition: all 0.4s ease;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-bottom-color: transparent;
}

.form-input.has-value {
  color: #222;
}

.form-input.error {
  border-bottom-color: #ff6b6b;
}

.form-input::placeholder {
  color: #bbb;
  font-weight: 300;
  letter-spacing: 0.4px;
}

.input-underline {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 0;
  height: 1px;
  background: #333;
  transition: all 0.4s ease;
  transform: translateX(-50%);
}

.form-input:focus + .input-underline {
  width: 100%;
}

.password-hint {
  margin-top: 12px;
  font-size: 11px;
  font-weight: 300;
  color: #999;
  letter-spacing: 0.3px;
  text-align: center;
}

.message-area {
  min-height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: -20px 0 0 0;
}

.error-message {
  font-size: 12px;
  font-weight: 300;
  color: #888;
  letter-spacing: 0.3px;
  text-align: center;
}

.submit-btn {
  padding: 22px 56px;
  border: 1px solid #e0e0e0;
  border-radius: 1px;
  background: transparent;
  font-size: 13px;
  font-weight: 300;
  color: #333;
  letter-spacing: 0.6px;
  cursor: pointer;
  transition: all 0.4s ease;
  margin-top: 20px;
  text-transform: uppercase;
  position: relative;
  overflow: hidden;
}

.submit-btn:hover:not(:disabled) {
  background: #333;
  color: white;
  border-color: #333;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.submit-btn:disabled {
  background: #f8f8f8;
  color: #bbb;
  border-color: #f0f0f0;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.submit-btn.loading {
  color: #888;
}

.loading-text {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.loading-dot {
  width: 4px;
  height: 4px;
  background: #888;
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}

.login-link {
  margin-top: 72px;
  font-size: 13px;
  font-weight: 300;
  letter-spacing: 0.3px;
}

.link-text {
  color: #999;
}

.link {
  color: #333;
  text-decoration: none;
  font-weight: 300;
  letter-spacing: 0.4px;
  margin-left: 6px;
  transition: all 0.3s ease;
  border-bottom: 1px solid transparent;
  padding-bottom: 1px;
}

.link:hover {
  border-bottom-color: #333;
  color: #000;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .register {
    padding: 32px 16px;
  }
  
  .register-container {
    max-width: 340px;
  }
  
  .register-header {
    margin-bottom: 68px;
  }
  
  .register-title {
    font-size: 30px;
    margin-bottom: 16px;
  }
  
  .register-subtitle {
    font-size: 14px;
    margin-bottom: 28px;
  }
  
  .register-form {
    gap: 40px;
  }
  
  .form-input {
    padding: 18px 0;
    font-size: 15px;
  }
  
  .submit-btn {
    padding: 18px 48px;
    font-size: 12px;
    margin-top: 16px;
  }
  
  .login-link {
    margin-top: 56px;
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .register {
    padding: 24px 12px;
  }
  
  .register-container {
    max-width: 300px;
  }
  
  .register-title {
    font-size: 26px;
  }
  
  .register-form {
    gap: 36px;
  }
  
  .form-input {
    padding: 16px 0;
    font-size: 14px;
  }
  
  .submit-btn {
    padding: 16px 40px;
    font-size: 11px;
  }
}
</style> 
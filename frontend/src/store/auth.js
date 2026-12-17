import { defineStore } from 'pinia'
import api from '../services/api'
import router from '../router'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    user: JSON.parse(localStorage.getItem('user')) || null,
    error: null,
    loading: false,
  }),
  getters: {
    isAuthenticated: (state) => !!state.token,
    currentUser: (state) => state.user,
    userRole: (state) => state.user?.role || 'student', // Default to student role
  },
  actions: {
    async login(credentials) {
      this.loading = true;
      this.error = null;
      try {
        const response = await api.post('/auth/login', credentials);
        this.token = response.data.token;
        this.user = response.data.user;
        localStorage.setItem('token', this.token);
        localStorage.setItem('user', JSON.stringify(this.user));
        api.defaults.headers.common['Authorization'] = `Bearer ${this.token}`;
        router.push({ name: 'home' });
      } catch (err) {
        this.error = err.response?.data?.message || 'Login failed';
        console.error("Login error:", err);
      } finally {
        this.loading = false;
      }
    },
    async register(credentials) {
      this.loading = true;
      this.error = null;
      try {
        await api.post('/auth/register', credentials);
        // Optionally auto-login after register or redirect to login
        router.push({ name: 'login', query: { registered: 'true' } }); 
      } catch (err) {
        this.error = err.response?.data?.message || 'Registration failed';
        console.error("Register error:", err);
      } finally {
        this.loading = false;
      }
    },
    logout() {
      this.token = null;
      this.user = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      delete api.defaults.headers.common['Authorization'];
      router.push({ name: 'login' });
    },
    // Action to initialize token from localStorage on app load
    initializeAuth() {
        const token = localStorage.getItem('token');
        if (token) {
            this.token = token;
            this.user = JSON.parse(localStorage.getItem('user'));
            api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }
    },
    // NEW ACTION - Update user's class information
    updateUserClass(classId) {
        if (this.user) {
            this.user.class_id = classId;
            localStorage.setItem('user', JSON.stringify(this.user)); // Update localStorage too
        }
    }
  },
}) 
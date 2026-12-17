import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import HomeView from '../views/HomeView.vue'
import BooksView from '../views/BooksView.vue'
import ManageClassesView from '../views/ManageClassesView.vue'
import LeaderboardView from '../views/LeaderboardView.vue'
import ProfileView from '../views/profile/ProfileView.vue'
import ProfileShelfView from '../views/profile/ProfileShelfView.vue'
import ProfileHistoryView from '../views/profile/ProfileHistoryView.vue'
import ProfileReadingShelfView from '../views/MyShelf.vue'
import IsbnLookupView from '../views/IsbnLookupView.vue'
import FinishedBooksView from '../views/FinishedBooksView.vue'
import PetBattleView from '../views/PetBattleView.vue'
import { useAuthStore } from '../store/auth'
import { ElMessage } from 'element-plus'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { requiresGuest: true }
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView,
      meta: { requiresGuest: true }
    },
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { requiresAuth: true }
    },
    {
      path: '/library',
      name: 'library',
      component: BooksView,
      meta: { requiresAuth: true }
    },
    {
      path: '/books',
      name: 'books',
      component: BooksView,
      meta: { requiresAuth: true }
    },
    {
      path: '/shelf',
      name: 'shelf',
      component: ProfileReadingShelfView,
      meta: { requiresAuth: true }
    },
    {
      path: '/my-shelf',
      name: 'my-shelf',
      redirect: '/profile/shelf'
    },
    {
      path: '/finished-books',
      name: 'finished-books',
      redirect: '/profile/finished'
    },
    {
      path: '/isbn-lookup',
      name: 'isbn-lookup',
      component: IsbnLookupView,
      meta: { requiresAuth: true }
    },
    {
      path: '/leaderboards',
      name: 'leaderboards',
      component: LeaderboardView,
      meta: { requiresAuth: true }
    },
    {
      path: '/manage-classes',
      name: 'manage-classes',
      component: ManageClassesView,
      meta: { requiresAuth: true, requiresTeacher: true }
    },
    {
      path: '/pet-battle',
      name: 'pet-battle',
      component: PetBattleView,
      meta: { requiresAuth: true }
    },
    {
      path: '/profile',
      name: 'profile',
      component: ProfileView,
      meta: { requiresAuth: true },
      redirect: '/profile/shelf',
      children: [
        {
          path: 'shelf',
          name: 'profile-shelf',
          component: ProfileReadingShelfView,
        },
        {
          path: 'finished',
          name: 'profile-finished',
          component: FinishedBooksView,
        },
        {
          path: 'history',
          name: 'profile-history',
          component: ProfileHistoryView,
        },
        {
          path: 'mypets',
          name: 'profile-pets',
          component: () => import('../views/profile/ProfilePetsView.vue'),
          meta: { title: '我的宠物' }
        },
        {
          path: 'myrankings',
          name: 'profile-myrankings',
          component: () => import('../views/profile/ProfileMyRankingsView.vue'),
          meta: { title: '我的排行' }
        }
      ]
    }
  ]
})

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next({ name: 'login' })
  } else if (to.meta.requiresGuest && authStore.isAuthenticated) {
    next({ name: 'home' })
  } else if (to.meta.requiresTeacher && authStore.currentUser?.role !== 'teacher') {
    ElMessage.error('您没有权限访问此页面。');
    next({ name: 'home' });
  } else {
    next()
  }
})

export default router 
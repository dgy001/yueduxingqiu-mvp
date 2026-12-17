<template>
  <div class="books-view">
    <!-- 页面标题 -->
    <div class="header-section">
      <div class="header-container">
        <h1 class="page-title">阅读宇宙</h1>
        <div class="title-divider"></div>
        <p class="page-subtitle">在无限的知识空间中漂浮</p>
      </div>
    </div>

    <!-- 搜索控制台 -->
    <div class="search-console">
      <div class="console-container">
        <div class="search-input-wrapper">
          <div class="search-icon">🔍</div>
          <input 
            v-model="searchQuery"
            type="text"
            placeholder="搜索书籍标题、作者或ISBN..."
            class="search-input"
            @input="handleSearch"
            @focus="isSearchFocused = true"
            @blur="isSearchFocused = false"
          />
          <div v-if="searchQuery" class="clear-search" @click="clearSearch">×</div>
        </div>
        
        <!-- 搜索统计 -->
        <div v-if="searchQuery" class="search-stats">
          <span class="search-result-count">
            找到 {{ filteredBooks.length }} 个实体
          </span>
          <div class="search-pulse"></div>
        </div>
        
        <!-- 搜索过滤器 -->
        <div class="search-filters" :class="{ active: isSearchFocused || searchQuery }">
          <button 
            class="filter-btn" 
            :class="{ active: searchFilter === 'all' }"
            @click="searchFilter = 'all'"
          >
            全部
          </button>
          <button 
            class="filter-btn" 
            :class="{ active: searchFilter === 'reading' }"
            @click="searchFilter = 'reading'"
          >
            已连接
          </button>
          <button 
            class="filter-btn" 
            :class="{ active: searchFilter === 'available' }"
            @click="searchFilter = 'available'"
          >
            可连接
          </button>
        </div>
      </div>
    </div>

    <!-- 3D宇宙空间 -->
    <div class="universe-3d">
      <!-- 网格背景 -->
      <div class="cosmic-grid">
        <div class="grid-points">
          <div class="grid-point"></div>
        </div>
      </div>
      
      <!-- 透视参考线 -->
      <div class="perspective-lines">
        <div class="horizon-line"></div>
        <div class="vanishing-point"></div>
      </div>
      
      <div v-if="loadingBooks" class="loading-space">
        <div v-for="i in 6" :key="i" class="floating-placeholder" :style="getDepthPosition(i)"></div>
      </div>
      
      <div v-else-if="!books.length" class="empty-universe">
        <div class="void-center">
          <div class="void-core"></div>
          <div class="void-ring"></div>
          <div class="void-ring"></div>
        </div>
        <div class="void-message">
          <h3 class="void-title">静寂虚空</h3>
          <p class="void-description">等待知识的光芒</p>
        </div>
      </div>
      
      <div v-else-if="searchQuery && !filteredBooks.length" class="search-empty">
        <div class="search-void-center">
          <div class="search-void-core"></div>
          <div class="search-ripple"></div>
          <div class="search-ripple"></div>
          <div class="search-ripple"></div>
        </div>
        <div class="search-void-message">
          <h3 class="search-void-title">未发现匹配实体</h3>
          <p class="search-void-description">尝试调整搜索条件</p>
          <button class="reset-search-btn" @click="clearSearch">重置搜索</button>
        </div>
      </div>
      
      <div v-else class="cosmic-books" ref="cosmicContainer">
        <div 
          v-for="(book, index) in filteredBooks" 
          :key="book.id" 
          class="book-entity"
          :class="[getDepthClass(index), getBookHighlightClass(book), { selected: selectedBook === book.id }]"
          :style="getCosmicPosition(index)"
          @click="selectBook(book, book.id)"
        >
          <!-- 书籍球体 -->
          <div class="entity-sphere" :class="getEntitySize(book.reading_count)">
            <!-- 球体表面 -->
            <div class="sphere-surface">
              <!-- 内容核心 -->
              <div class="content-core">
                <img 
                  v-if="book.cover_image_url"
                  :src="book.cover_image_url"
                  :alt="book.title"
                  class="core-texture"
                  @error="handleImageError"
            />
                <div v-else class="core-placeholder">
                  <span class="core-symbol">{{ book.title.substring(0, 2) }}</span>
                </div>
              </div>
            </div>
            
            <!-- 数据标签 -->
            <div class="data-tag">
              <span class="data-count">{{ book.reading_count || 0 }}</span>
            </div>
          </div>
          
          <!-- 轨道系统 -->
          <div v-if="book.readers && book.readers.length" class="orbit-system">
            <!-- 轨道环 -->
            <div 
              v-for="orbitLevel in Math.min(3, Math.ceil(book.readers.length / 4))" 
              :key="orbitLevel"
              class="orbit-ring"
              :style="getOrbitStyle(orbitLevel)"
            ></div>
            
            <!-- 轨道节点 -->
            <div 
              v-for="(reader, readerIndex) in book.readers.slice(0, 12)" 
              :key="reader"
              class="orbit-node"
              :style="getNodeOrbitStyle(readerIndex, book.readers.length, index)"
              :title="reader"
            >
              <div class="node-dot"></div>
            </div>
          </div>
          
          <!-- 信息面板 -->
          <div class="info-panel" :class="{ active: selectedBook === book.id }">
            <div class="panel-header">
              <h3 class="entity-title">{{ book.title }}</h3>
              <p class="entity-author">{{ book.author || '未知作者' }}</p>
            </div>
            
            <div v-if="book.readers && book.readers.length" class="readers-section">
              <div class="readers-header">连接节点</div>
              <div class="readers-grid">
                <span v-for="(reader, i) in book.readers.slice(0, 6)" :key="reader" class="reader-node">
                  {{ reader }}
                </span>
                <span v-if="book.readers.length > 6" class="more-nodes">
                  +{{ book.readers.length - 6 }}
                </span>
              </div>
            </div>
            
            <div v-else class="no-connections">
              <span class="waiting-connection">等待连接</span>
            </div>
            
            <div class="panel-controls">
              <button 
                v-if="!isUserReading(book)"
                class="control-btn primary" 
                @click.stop="handlePanelJoinReading(book)"
              >
                建立连接
              </button>
              <button 
                v-else
                class="control-btn connected" 
                @click.stop="handlePanelGoToShelf(book)"
              >
                已连接 · 查看进度
              </button>
              <button class="control-btn secondary" @click.stop="viewDetails(book, $event)">
                数据详情
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 数据统计 -->
    <div v-if="userRole === 'teacher'" class="universe-stats">
      <div class="stats-container">
        <div class="stat-block">
          <div class="stat-value">{{ stats.totalUniqueBooks || 0 }}</div>
          <div class="stat-label">实体</div>
        </div>
        <div class="stat-separator"></div>
        <div class="stat-block">
          <div class="stat-value">{{ stats.totalReadingSessions || 0 }}</div>
          <div class="stat-label">连接</div>
        </div>
        <div class="stat-separator"></div>
        <div class="stat-block">
          <div class="stat-value">{{ stats.totalPagesRead || 0 }}</div>
          <div class="stat-label">数据</div>
        </div>
      </div>
      <div v-if="errorStats" class="error-display">{{ errorStats }}</div>
    </div>

    <div v-if="errorBooks" class="error-display">{{ errorBooks }}</div>

    <!-- 书籍详情浮动卡片 -->
    <div 
      v-if="showBookDetails && selectedBookDetails" 
      class="book-details-overlay"
      @click="closeBookDetails"
    >
      <div 
        class="book-details-card"
        :class="cardPositionClass"
        :style="cardPosition"
        @click.stop
      >
        <!-- 关闭按钮 -->
        <button class="details-close-btn" @click="closeBookDetails">×</button>
        
        <!-- 书籍基本信息 -->
        <div class="details-header">
          <div class="details-cover">
            <img 
              v-if="selectedBookDetails.cover_image_url"
              :src="selectedBookDetails.cover_image_url"
              :alt="selectedBookDetails.title"
              class="details-cover-image"
            />
            <div v-else class="details-cover-placeholder">
              <span class="placeholder-symbol">{{ selectedBookDetails.title.substring(0, 2) }}</span>
            </div>
          </div>
          
          <div class="details-info">
            <h3 class="details-title">{{ selectedBookDetails.title }}</h3>
            <p class="details-author">{{ selectedBookDetails.author || '未知作者' }}</p>
            <p class="details-publisher">{{ selectedBookDetails.publisher || '未知' }}</p>
            <p class="details-isbn">ISBN: {{ selectedBookDetails.isbn || '无' }}</p>
          </div>
        </div>
        
        <!-- 阅读统计 -->
        <div class="details-stats">
          <div class="stat-item">
            <span class="stat-label">当前读者</span>
            <span class="stat-value">{{ selectedBookDetails.reading_count || 0 }} 人</span>
          </div>
          
          <!-- 读者列表 -->
          <div v-if="selectedBookDetails.readers && selectedBookDetails.readers.length" class="readers-list">
            <div class="readers-tags">
              <span 
                v-for="reader in selectedBookDetails.readers" 
                :key="reader" 
                class="reader-tag"
              >
                {{ reader }}
              </span>
            </div>
          </div>
        </div>
        
        <!-- 操作按钮 -->
        <div class="details-actions">
          <button 
            v-if="!isUserReading(selectedBookDetails)"
            class="action-btn primary" 
            @click.stop="handleJoinReading"
            :disabled="!selectedBookDetails?.isbn"
          >
            建立连接
          </button>
          <button 
            v-else
            class="action-btn connected" 
            @click.stop="handleGoToShelf"
          >
            已连接 · 查看进度
          </button>
        </div>
        
        <!-- 指向星球的箭头 -->
        <div class="details-arrow" :class="arrowDirection"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, nextTick, onUnmounted, watch } from 'vue';
import { useAuthStore } from '../store/auth';
import api from '../services/api';
import { ElMessage, ElDialog, ElButton } from 'element-plus';
import { useRouter } from 'vue-router';

const authStore = useAuthStore();
const userRole = computed(() => authStore.userRole);
const router = useRouter();

const books = ref([]);
const loadingBooks = ref(true);
const errorBooks = ref(null);
const selectedBook = ref(-1);

const stats = ref({});
const errorStats = ref(null);

// 书籍详情弹窗相关
const showBookDetails = ref(false);
const selectedBookDetails = ref(null);
const clickedPlanetElement = ref(null);
const cardPosition = ref({});
const cardPositionClass = ref('');
const arrowDirection = ref('');

// 搜索功能相关
const searchQuery = ref('');
const searchFilter = ref('all');
const isSearchFocused = ref(false);
const searchDebounceTimer = ref(null);

// 用户阅读书籍列表
const userReadingBooks = ref([]);

// 搜索过滤后的书籍列表
const filteredBooks = computed(() => {
  let filtered = books.value;
  
  // 文本搜索过滤
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase().trim();
    filtered = filtered.filter(book => 
      book.title?.toLowerCase().includes(query) ||
      book.author?.toLowerCase().includes(query) ||
      book.isbn?.toLowerCase().includes(query) ||
      book.publisher?.toLowerCase().includes(query)
    );
  }
  
  // 状态过滤
  if (searchFilter.value === 'reading') {
    filtered = filtered.filter(book => isUserReading(book));
  } else if (searchFilter.value === 'available') {
    filtered = filtered.filter(book => !isUserReading(book));
  }
  
  return filtered;
});

const fetchBooks = async () => {
  loadingBooks.value = true;
  errorBooks.value = null;
  try {
    const response = await api.get('/books');
    console.log("Data from /api/books in BooksView:", response.data);
    books.value = response.data;
  } catch (err) {
    errorBooks.value = err.response?.data?.message || '获取数据失败';
    console.error("Fetch books error:", err);
  } finally {
    loadingBooks.value = false;
  }
};

const fetchUserReadingBooks = async () => {
  try {
    const response = await api.get('/user-books/reading');
    userReadingBooks.value = response.data;
  } catch (err) {
    console.error("Fetch user reading books error:", err);
  }
};

// 检查用户是否已经在阅读某本书
const isUserReading = (book) => {
  return userReadingBooks.value.some(userBook => userBook.book_id === book.id);
};

// 获取用户阅读状态
const getUserBookStatus = (book) => {
  const userBook = userReadingBooks.value.find(userBook => userBook.book_id === book.id);
  return userBook || null;
};

const fetchStats = async () => {
  if (userRole.value !== 'teacher') return;
  
  errorStats.value = null;
  try {
    const response = await api.get('/stats/class');
    stats.value = response.data;
  } catch (err) {
    errorStats.value = err.response?.data?.message || '获取统计失败';
    console.error("Fetch stats error:", err);
  }
};

// 3D宇宙定位系统
const getDepthPosition = (index) => {
  const depths = [0.3, 0.5, 0.7, 0.9, 1.0, 1.2];
  const depth = depths[index % depths.length];
  return {
    left: Math.random() * 80 + 10 + '%',
    top: Math.random() * 60 + 20 + '%',
    transform: `scale(${depth})`,
    opacity: 0.3 + depth * 0.7,
    animationDelay: Math.random() * 3 + 's'
  };
};

const getDepthClass = (index) => {
  const layers = ['depth-far', 'depth-middle', 'depth-near'];
  return layers[index % 3];
};

const getCosmicPosition = (index) => {
  // 智能网格分布 + 随机偏移，避免重叠
  const totalBooks = filteredBooks.value.length;
  
  // 计算网格尺寸
  const cols = Math.ceil(Math.sqrt(totalBooks * 1.5)); // 稍微宽一点的网格
  const rows = Math.ceil(totalBooks / cols);
  
  // 当前星球在网格中的位置
  const col = index % cols;
  const row = Math.floor(index / cols);
  
  // 基础网格位置 (留边距)
  const gridX = 10 + (col * 80) / (cols - 1 || 1); // 10%-90%范围
  const gridY = 12 + (row * 35) / (rows - 1 || 1); // 12%-47%范围
  
  // 添加随机偏移避免过于规整
  const offsetX = (Math.sin(index * 2.3) * 8); // ±8%偏移
  const offsetY = (Math.cos(index * 3.7) * 6); // ±6%偏移
  
  // 最终位置
  const finalX = Math.max(5, Math.min(95, gridX + offsetX));
  const finalY = Math.max(8, Math.min(48, gridY + offsetY));
  
  // 深度基于行数和随机因子
  const baseDepth = 0.7 + (row * 0.1); // 后排更远
  const randomDepth = (Math.sin(index * 5.1) * 0.2); // 随机深度变化
  const depth = Math.max(0.6, Math.min(1.2, baseDepth + randomDepth));
  
  // 动画延迟避免同步
  const baseDelay = (index * 3.7) % 30;
  const randomOffset = (index * 7.3) % 5;
  
  return {
    left: `${finalX}%`,
    top: `${finalY}%`,
    '--depth-scale': depth,
    '--animation-delay': (baseDelay + randomOffset) + 's',
    '--animation-duration': (28 + (index % 8)) + 's',
    zIndex: Math.floor(depth * 10),
    opacity: 0.6 + depth * 0.4
  };
};

const getEntitySize = (readingCount) => {
  if (readingCount >= 5) return 'size-large';
  if (readingCount >= 2) return 'size-medium';
  return 'size-small';
};

const getOrbitStyle = (orbitLevel) => {
  const radius = 60 + orbitLevel * 20;
  return {
    width: radius * 2 + 'px',
    height: radius * 2 + 'px',
    animationDuration: (30 + orbitLevel * 10) + 's',
    opacity: 0.15 - orbitLevel * 0.03
  };
};

const getNodeOrbitStyle = (index, total, bookIndex) => {
  const orbitLevel = Math.floor(index / 4); // 每4个节点一个轨道
  const angleInOrbit = (index % 4) * (360 / Math.min(4, total - orbitLevel * 4));
  const radius = 60 + orbitLevel * 20;
  
  // 使用更分散的延迟，避免同步
  const baseDelay = (index * 5.1 + bookIndex * 2.3) % 45;
  const duration = 40 + orbitLevel * 8 + (index % 6);
  
  return {
    '--orbit-angle': angleInOrbit + 'deg',
    '--orbit-radius': radius + 'px',
    '--animation-delay': baseDelay + 's',
    '--animation-duration': duration + 's'
  };
};

const selectBook = (book, bookId) => {
  selectedBook.value = selectedBook.value === bookId ? -1 : bookId;
};

const handleImageError = (event) => {
  console.error('Error loading image');
};

const joinReading = async (book) => {
  try {
    // 检查书籍是否有ISBN
    if (!book.isbn) {
      ElMessage.warning('该书籍缺少ISBN信息，无法添加到书架');
      return;
    }

    // 调用API添加书籍到用户书架
    const response = await api.post('/user-books/add-from-isbn', {
      isbn: book.isbn,
      total_pages_override: book.total_pages
    });

    ElMessage.success(`成功建立与《${book.title}》的连接！已添加到您的书架`);
    
    // 刷新书籍列表以更新读者信息
    await fetchBooks();
    // 刷新用户阅读书籍列表
    await fetchUserReadingBooks();
    
    // 可选：跳转到书架页面
    setTimeout(() => {
      if (confirm('是否前往书架查看？')) {
        router.push('/shelf');
      }
    }, 1500);
    
  } catch (error) {
    console.error('Error joining reading:', error);
    const errorMessage = error.response?.data?.message || '建立连接失败';
    ElMessage.error(errorMessage);
  }
};

// 详情卡片中的建立连接处理
const handleJoinReading = async () => {
  if (!selectedBookDetails.value) {
    ElMessage.error('没有选中的书籍');
    return;
  }
  
  try {
    await joinReading(selectedBookDetails.value);
    // 连接成功后关闭详情卡片
    closeBookDetails();
  } catch (error) {
    console.error('Error in handleJoinReading:', error);
  }
};

// 详情卡片中的跳转书架处理
const handleGoToShelf = () => {
  if (!selectedBookDetails.value) return;
  
  closeBookDetails();
  router.push('/shelf');
};

// 智能定位逻辑
const calculateCardPosition = (planetElement) => {
  if (!planetElement) return {};
  
  const rect = planetElement.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const viewportWidth = window.innerWidth;
  const cardHeight = 280; // 进一步减小卡片高度
  const cardWidth = 400;  // 进一步减小卡片宽度
  const margin = 15;
  
  // 计算星球中心位置
  const planetCenterX = rect.left + rect.width / 2;
  const planetCenterY = rect.top + rect.height / 2;
  
  // 由于星球现在都在上中部，优先显示在下方
  const availableSpaceBelow = viewportHeight - planetCenterY - rect.height / 2;
  const availableSpaceAbove = planetCenterY - rect.height / 2;
  
  // 只有在下方空间严重不足时才显示在上方
  const showAbove = availableSpaceBelow < cardHeight + margin && availableSpaceAbove > cardHeight + margin;
  
  let top, left;
  let positionClass = '';
  let arrow = '';
  
  if (showAbove) {
    // 显示在星球上方
    top = planetCenterY - rect.height / 2 - cardHeight - 15;
    positionClass = 'position-above';
    arrow = 'arrow-down';
  } else {
    // 优先显示在星球下方
    top = planetCenterY + rect.height / 2 + 15;
    positionClass = 'position-below';
    arrow = 'arrow-up';
  }
  
  // 水平居中，但确保不超出屏幕
  left = planetCenterX - cardWidth / 2;
  let arrowOffset = 50; // 箭头相对于卡片左边的偏移百分比
  
  if (left < margin) {
    // 卡片贴左边时，调整箭头位置
    arrowOffset = ((planetCenterX - margin) / cardWidth) * 100;
    left = margin;
  } else if (left + cardWidth > viewportWidth - margin) {
    // 卡片贴右边时，调整箭头位置
    const rightEdge = viewportWidth - margin;
    arrowOffset = ((planetCenterX - (rightEdge - cardWidth)) / cardWidth) * 100;
    left = rightEdge - cardWidth;
  }
  
  // 确保箭头偏移在合理范围内
  arrowOffset = Math.max(15, Math.min(85, arrowOffset));
  
  // 最终边界检测 - 确保卡片完全在视口内
  if (top < margin) {
    top = margin;
  } else if (top + cardHeight > viewportHeight - margin) {
    top = viewportHeight - cardHeight - margin;
  }
  
  cardPositionClass.value = positionClass;
  arrowDirection.value = arrow;
  
  return {
    position: 'fixed',
    top: `${top}px`,
    left: `${left}px`,
    width: `${cardWidth}px`,
    '--arrow-offset': `${arrowOffset}%`,
    zIndex: 1001
  };
};

const viewDetails = async (book, event) => {
  try {
    // 保存点击的星球元素
    clickedPlanetElement.value = event.currentTarget.closest('.book-entity');
    
    if (!clickedPlanetElement.value) {
      ElMessage.error('无法定位星球位置');
      return;
    }
    
    if (!book || !book.id) {
      ElMessage.error('书籍数据无效');
      return;
    }
    
    // 获取书籍详细信息
    const response = await api.get(`/books/id/${book.id}`);
    const bookDetails = response.data;
    
    // 计算卡片位置
    cardPosition.value = calculateCardPosition(clickedPlanetElement.value);
    
    // 显示详情卡片
    showBookDetails.value = true;
    selectedBookDetails.value = {
      ...bookDetails,
      reading_count: book.reading_count,
      readers: book.readers
    };
    
    // 强制触发DOM更新
    await nextTick();
    
  } catch (error) {
    console.error('Error fetching book details:', error);
    ElMessage.error('获取书籍详情失败: ' + (error.response?.data?.message || error.message));
  }
};

const closeBookDetails = () => {
  showBookDetails.value = false;
  selectedBookDetails.value = null;
  clickedPlanetElement.value = null;
  cardPosition.value = {};
  cardPositionClass.value = '';
  arrowDirection.value = '';
};

const goToShelf = (book) => {
  // 跳转到书架页面
  router.push('/shelf');
};

// 搜索处理方法
const handleSearch = () => {
  // 防抖处理
  if (searchDebounceTimer.value) {
    clearTimeout(searchDebounceTimer.value);
  }
  
  searchDebounceTimer.value = setTimeout(() => {
    // 触发搜索动画
    triggerSearchAnimation();
  }, 300);
};

const clearSearch = () => {
  searchQuery.value = '';
  searchFilter.value = 'all';
  triggerSearchAnimation();
};

const triggerSearchAnimation = () => {
  // 为搜索结果添加动画效果
  const cosmicContainer = document.querySelector('.cosmic-books');
  if (cosmicContainer) {
    cosmicContainer.classList.add('search-updating');
    setTimeout(() => {
      cosmicContainer.classList.remove('search-updating');
    }, 600);
  }
};

// 检查书籍是否匹配搜索条件
const isBookMatched = (book) => {
  if (!searchQuery.value.trim()) return false;
  
  const query = searchQuery.value.toLowerCase().trim();
  return book.title?.toLowerCase().includes(query) ||
         book.author?.toLowerCase().includes(query) ||
         book.isbn?.toLowerCase().includes(query) ||
         book.publisher?.toLowerCase().includes(query);
};

// 获取书籍的高亮类名
const getBookHighlightClass = (book) => {
  if (searchQuery.value.trim() && isBookMatched(book)) {
    return 'search-matched';
  }
  return '';
};

// 键盘快捷键处理
const handleKeydown = (event) => {
  // ESC 清除搜索
  if (event.key === 'Escape') {
    clearSearch();
    document.querySelector('.search-input')?.blur();
  }
  
  // Ctrl+F 或 Cmd+F 聚焦搜索框
  if ((event.ctrlKey || event.metaKey) && event.key === 'f') {
    event.preventDefault();
    document.querySelector('.search-input')?.focus();
  }
};

onMounted(() => {
  fetchBooks();
  fetchStats();
  fetchUserReadingBooks();
  
  // 添加键盘事件监听
  document.addEventListener('keydown', handleKeydown);
  
  // 监听窗口大小变化，重新计算卡片位置
  window.addEventListener('resize', () => {
    if (showBookDetails.value && clickedPlanetElement.value) {
      cardPosition.value = calculateCardPosition(clickedPlanetElement.value);
    }
  });
});

// 清理监听器
onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('resize', () => {});
});

// 信息面板中的建立连接处理
const handlePanelJoinReading = async (book) => {
  try {
    await joinReading(book);
    // 关闭选中状态
    selectedBook.value = -1;
  } catch (error) {
    console.error('Error in handlePanelJoinReading:', error);
  }
};

// 信息面板中的跳转书架处理
const handlePanelGoToShelf = (book) => {
  router.push('/shelf');
};
</script>

<style scoped>
.books-view {
  max-width: none;
  margin: 0;
  padding: 0;
  min-height: 100vh;
  background: #ffffff;
  color: #000000;
  position: relative;
  overflow: hidden;
}

/* 页面标题 */
.header-section {
  text-align: center;
  margin-bottom: 20px;
  padding-top: 20px;
  position: relative;
  z-index: 100;
}

.page-title {
  font-size: 48px;
  font-weight: 100;
  color: #000000;
  margin: 0 0 15px 0;
  letter-spacing: 4px;
}

.title-divider {
  width: 100px;
  height: 1px;
  background: #000000;
  margin: 0 auto 15px auto;
}

.page-subtitle {
  font-size: 16px;
  font-weight: 300;
  color: #666666;
  margin: 0;
  letter-spacing: 2px;
}

/* 搜索控制台 */
.search-console {
  text-align: center;
  margin-bottom: 30px;
  padding: 20px 0;
  background: linear-gradient(180deg, rgba(248,248,248,0.8) 0%, rgba(255,255,255,0.9) 100%);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(0,0,0,0.05);
}

.console-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 0 20px;
}

.search-input-wrapper {
  position: relative;
  display: inline-block;
  margin-bottom: 15px;
}

.search-icon {
  position: absolute;
  top: 50%;
  left: 15px;
  transform: translateY(-50%);
  font-size: 16px;
  color: #999;
  transition: all 0.3s ease;
  z-index: 2;
}

.search-input {
  width: 400px;
  padding: 15px 50px 15px 45px;
  border: 2px solid transparent;
  border-radius: 25px;
  font-size: 14px;
  font-weight: 300;
  color: #333;
  background: #ffffff;
  box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  transition: all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
  letter-spacing: 0.5px;
}

.search-input:focus {
  outline: none;
  border-color: #000000;
  box-shadow: 0 8px 30px rgba(0,0,0,0.15);
  transform: translateY(-2px);
}

.search-input:focus + .search-icon {
  color: #000;
  transform: translateY(-50%) scale(1.1);
}

.search-input::placeholder {
  color: #bbb;
  font-weight: 300;
  letter-spacing: 0.3px;
}

.clear-search {
  position: absolute;
  top: 50%;
  right: 15px;
  transform: translateY(-50%);
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: #999;
  cursor: pointer;
  border-radius: 50%;
  transition: all 0.3s ease;
  z-index: 2;
}

.clear-search::before {
  content: '';
  position: absolute;
  top: -8px;
  left: -8px;
  right: -8px;
  bottom: -8px;
  background: transparent;
  pointer-events: auto;
  z-index: -1;
  border-radius: 33px;
}

.clear-search:hover {
  background: #f0f0f0;
  color: #333;
  transform: translateY(-50%) scale(1.1);
}

/* 搜索统计 */
.search-stats {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 15px 0;
  animation: fadeInUp 0.5s ease;
}

.search-result-count {
  font-size: 13px;
  font-weight: 500;
  color: #666;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.search-pulse {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #000;
  animation: searchPulse 1.5s ease-in-out infinite;
}

/* 搜索过滤器 */
.search-filters {
  display: flex;
  justify-content: center;
  gap: 8px;
  opacity: 0;
  transform: translateY(10px);
  transition: all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
}

.search-filters.active {
  opacity: 1;
  transform: translateY(0);
}

.filter-btn {
  padding: 8px 20px;
  border: 1px solid #e0e0e0;
  border-radius: 20px;
  background: #ffffff;
  color: #666;
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 1px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.165, 0.84, 0.44, 1);
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
  position: relative;
}

.filter-btn::before {
  content: '';
  position: absolute;
  top: -20px;
  left: -20px;
  right: -20px;
  bottom: -20px;
  background: transparent;
  pointer-events: auto;
  z-index: -1;
}

.filter-btn:hover {
  border-color: #ccc;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.filter-btn.active {
  background: #000000;
  color: #ffffff;
  border-color: #000000;
  transform: translateY(-1px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.2);
}

/* 3D宇宙空间 */
.universe-3d {
  position: relative;
  height: calc(100vh - 150px);
  margin-bottom: 20px;
  overflow: hidden;
  perspective: 1000px;
  background: 
    linear-gradient(180deg, #ffffff 0%, #f8f8f8 50%, #f0f0f0 100%);
}

/* 网格背景 */
.cosmic-grid {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  opacity: 0.3;
  background-image: 
    linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px);
  background-size: 50px 50px;
  animation: grid-drift 120s linear infinite;
  pointer-events: none;
  z-index: -1;
}

.grid-points {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.grid-point {
  position: absolute;
  width: 2px;
  height: 2px;
  background: #000000;
  border-radius: 50%;
  animation: pulse-point 3s ease-in-out infinite;
  opacity: 0.3;
}

/* 透视参考线 */
.perspective-lines {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.horizon-line {
  position: absolute;
  top: 50%;
  left: 0;
  width: 100%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(0,0,0,0.1), transparent);
  transform: translateY(-50%);
}

.vanishing-point {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 4px;
  height: 4px;
  background: rgba(0,0,0,0.2);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  animation: pulse-point 4s ease-in-out infinite;
}

/* 加载状态 */
.loading-space {
  position: relative;
  width: 100%;
  height: 100%;
}

.floating-placeholder {
  position: absolute;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #f0f0f0;
  border: 1px solid #e0e0e0;
  animation: float-3d 6s ease-in-out infinite;
}

/* 空状态 */
.empty-universe {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
}

/* 虚空中心 */
.void-center {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 40px;
  height: 40px;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.void-core {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: #000000;
  border: 2px solid #ffffff;
  animation: void-pulse 6s ease-in-out infinite;
  box-shadow: 0 0 20px rgba(0,0,0,0.3);
}

.void-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 60px;
  height: 60px;
  border: 1px solid rgba(0,0,0,0.2);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  animation: void-rotate 40s linear infinite;
}

.void-ring:nth-child(2) {
  width: 80px;
  height: 80px;
  animation-duration: 60s;
  animation-direction: reverse;
  border-color: rgba(0,0,0,0.1);
}

.void-title {
  font-size: 32px;
  font-weight: 100;
  color: #000000;
  margin: 0 0 15px 0;
  letter-spacing: 3px;
}

.void-description {
  font-size: 16px;
  font-weight: 300;
  color: #666666;
  margin: 0;
  letter-spacing: 1px;
}

/* 搜索无结果状态 */
.search-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  animation: fadeInUp 0.6s ease;
}

.search-void-center {
  position: relative;
  width: 60px;
  height: 60px;
  margin-bottom: 40px;
}

.search-void-core {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: linear-gradient(135deg, #f0f0f0 0%, #e0e0e0 100%);
  border: 2px solid #d0d0d0;
  animation: searchVoidPulse 3s ease-in-out infinite;
  box-shadow: 0 0 20px rgba(0,0,0,0.1);
}

.search-ripple {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 80px;
  height: 80px;
  border: 1px solid rgba(0,0,0,0.1);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  animation: searchRipple 2s ease-out infinite;
}

.search-ripple:nth-child(2) {
  animation-delay: 0.5s;
}

.search-ripple:nth-child(3) {
  animation-delay: 1s;
}

.search-ripple:nth-child(4) {
  animation-delay: 1.5s;
}

.search-void-message {
  text-align: center;
}

.search-void-title {
  font-size: 28px;
  font-weight: 100;
  color: #333;
  margin: 0 0 15px 0;
  letter-spacing: 2px;
}

.search-void-description {
  font-size: 14px;
  font-weight: 300;
  color: #999;
  margin: 0 0 25px 0;
  letter-spacing: 1px;
}

.reset-search-btn {
  padding: 12px 24px;
  background: #000000;
  color: #ffffff;
  border: none;
  border-radius: 25px;
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 1px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.165, 0.84, 0.44, 1);
  box-shadow: 0 4px 15px rgba(0,0,0,0.2);
  position: relative;
}

.reset-search-btn::before {
  content: '';
  position: absolute;
  top: -8px;
  left: -8px;
  right: -8px;
  bottom: -8px;
  background: transparent;
  pointer-events: auto;
  z-index: -1;
  border-radius: 33px;
}

.reset-search-btn:hover {
  background: #333333;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0,0,0,0.3);
}

/* 宇宙书籍系统 */
.cosmic-books {
  position: relative;
  width: 100%;
  height: 100%;
  transition: all 0.6s cubic-bezier(0.165, 0.84, 0.44, 1);
}

.cosmic-books.search-updating {
  opacity: 0.7;
  transform: scale(0.98);
}

.book-entity {
  position: absolute;
  cursor: pointer;
  transform-style: preserve-3d;
  will-change: transform;
  pointer-events: auto;
  transform: scale(var(--depth-scale, 1));
  transition: all 1.0s cubic-bezier(0.165, 0.84, 0.44, 1);
  animation: entityAppear 0.8s cubic-bezier(0.165, 0.84, 0.44, 1) forwards;
  z-index: 10;
}

.book-entity::before {
  content: '';
  position: absolute;
  top: -40px;
  left: -40px;
  right: -40px;
  bottom: -40px;
  background: transparent;
  pointer-events: auto;
  z-index: -1;
  border-radius: 50%;
}

@keyframes entityAppear {
  0% {
    opacity: 0;
    transform: scale(0) rotate(180deg);
  }
  50% {
    opacity: 0.5;
    transform: scale(calc(var(--depth-scale, 1) * 0.8)) rotate(90deg);
  }
  100% {
    opacity: 1;
    transform: scale(var(--depth-scale, 1)) rotate(0deg);
  }
}

.book-entity .entity-sphere {
  animation: cosmic-float var(--animation-duration, 30s) ease-in-out infinite;
  animation-delay: var(--animation-delay, 0s);
  transform-origin: center center;
  position: relative;
  width: 80px;
  height: 80px;
  transition: all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  pointer-events: auto;
  z-index: 1;
}

.book-entity:hover {
  transform: scale(calc(var(--depth-scale, 1) * 1.2)) !important;
  z-index: 100 !important;
  transition: transform 1.5s cubic-bezier(0.165, 0.84, 0.44, 1) !important;
}

.book-entity:hover .entity-sphere {
  animation-play-state: paused !important;
  animation-fill-mode: forwards !important;
}

.book-entity:not(:hover) {
  transition: transform 1.2s cubic-bezier(0.165, 0.84, 0.44, 1) !important;
}

.book-entity:not(:hover) .entity-sphere {
  animation-play-state: running !important;
}

.book-entity.depth-far {
  opacity: 0.6;
  filter: none;
}

.book-entity.depth-middle {
  opacity: 0.8;
  filter: none;
}

.book-entity.depth-near {
  opacity: 1;
  filter: none;
}

/* 实体球体 */
.entity-sphere.size-small {
  width: 60px;
  height: 60px;
}

.entity-sphere.size-medium {
  width: 90px;
  height: 90px;
}

.entity-sphere.size-large {
  width: 110px;
  height: 110px;
}

.sphere-surface {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  position: relative;
  overflow: hidden;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.content-core {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 70%;
  height: 70%;
  border-radius: 50%;
  overflow: hidden;
}

.core-texture {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 4px;
  filter: grayscale(100%);
  opacity: 1;
}

.core-placeholder {
  width: 100%;
  height: 100%;
  background: #f8f8f8;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.core-symbol {
  font-size: 16px;
  font-weight: 600;
  color: #000000;
  letter-spacing: 0.5px;
}

.sphere-shadow {
  display: none;
}

.sphere-highlight {
  display: none;
}

.data-tag {
  position: absolute;
  bottom: -10px;
  right: -10px;
  background: #000000;
  color: #ffffff;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
}

/* 轨道系统 */
.orbit-system {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 200px;
  height: 200px;
  pointer-events: none;
}

.orbit-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(0,0,0,0.1);
  border-radius: 50%;
  animation: orbit-rotate 60s linear infinite;
}

.orbit-node {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 8px;
  height: 8px;
  transform-origin: 0 0;
  animation: node-orbit var(--animation-duration, 45s) linear infinite;
  animation-delay: var(--animation-delay, 0s);
}

.node-dot {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #000000;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 6px;
  font-weight: 600;
  transform: translate(-50%, -50%) translateX(var(--orbit-radius, 80px));
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
}

.node-trail {
  display: none;
}

/* 信息面板 */
.info-panel {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  width: 300px;
  background: #ffffff;
  padding: 20px;
  margin-top: 30px;
  opacity: 0;
  visibility: hidden;
  transition: all 0.6s cubic-bezier(0.165, 0.84, 0.44, 1);
  z-index: 50;
  box-shadow: 0 8px 32px rgba(0,0,0,0.15);
  pointer-events: auto;
}

.info-panel.active {
  opacity: 1;
  visibility: visible;
  transform: translateX(-50%) translateY(10px);
  transition: all 0.8s cubic-bezier(0.165, 0.84, 0.44, 1);
}

.panel-header {
  margin-bottom: 15px;
  border-bottom: 1px solid #e0e0e0;
  padding-bottom: 15px;
}

.entity-title {
  font-size: 18px;
  font-weight: 400;
  color: #000000;
  margin: 0 0 8px 0;
  line-height: 1.3;
  letter-spacing: 0.5px;
}

.entity-author {
  font-size: 14px;
  font-weight: 300;
  color: #666666;
  margin: 0;
  letter-spacing: 0.3px;
}

.readers-section {
  margin-bottom: 20px;
}

.readers-header {
  font-size: 12px;
  font-weight: 500;
  color: #000000;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 8px;
}

.readers-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.reader-node {
  font-size: 11px;
  font-weight: 400;
  color: #666666;
  background: #f8f8f8;
  padding: 2px 6px;
  letter-spacing: 0.3px;
}

.more-nodes {
  font-size: 11px;
  font-weight: 400;
  color: #999999;
  background: #f0f0f0;
  padding: 2px 6px;
}

.no-connections {
  margin-bottom: 20px;
}

.waiting-connection {
  font-size: 12px;
  font-weight: 300;
  color: #999999;
  letter-spacing: 0.5px;
}

.panel-controls {
  display: flex;
  gap: 10px;
}

.control-btn {
  flex: 1;
  padding: 10px 15px;
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 1px;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
  border: none;
  pointer-events: auto;
  z-index: 10;
  position: relative;
}

.control-btn::before {
  content: '';
  position: absolute;
  top: -16px;
  left: -16px;
  right: -16px;
  bottom: -16px;
  background: transparent;
  pointer-events: auto;
  z-index: -1;
}

.control-btn.primary {
  background: #000000;
  color: #ffffff;
}

.control-btn.primary:hover:not(:disabled) {
  background: #333333;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.control-btn.secondary {
  background: #ffffff;
  color: #000000;
  border: 1px solid #e0e0e0;
}

.control-btn.secondary:hover {
  background: #f8f8f8;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.control-btn.connected {
  background: #000000;
  color: #ffffff;
}

.control-btn.connected:hover {
  background: #333333;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.control-btn.connected::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
  transition: left 0.8s cubic-bezier(0.165, 0.84, 0.44, 1);
}

.control-btn.connected:hover::before {
  left: 100%;
}

/* 宇宙统计 */
.universe-stats {
  text-align: center;
  padding: 30px 0;
  border-top: 1px solid #e0e0e0;
  position: relative;
  z-index: 100;
}

.stats-container {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 60px;
}

.stat-block {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 48px;
  font-weight: 100;
  color: #000000;
  margin-bottom: 10px;
  letter-spacing: 2px;
}

.stat-label {
  font-size: 12px;
  font-weight: 500;
  color: #666666;
  text-transform: uppercase;
  letter-spacing: 2px;
}

.stat-separator {
  width: 1px;
  height: 50px;
  background: #e0e0e0;
}

/* 错误显示 */
.error-display {
  text-align: center;
  color: #666;
  font-size: 16px;
  margin: 40px 0;
}

/* 书籍详情浮动卡片 */
.book-details-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  animation: fadeIn 0.3s ease;
  pointer-events: auto;
}

.book-details-card {
  background: #ffffff;
  padding: 15px;
  border-radius: 6px;
  box-shadow: 0 12px 35px rgba(0, 0, 0, 0.12);
  position: fixed;
  animation: slideIn 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
  border: 1px solid #e8e8e8;
  max-height: 70vh;
  overflow-y: auto;
  pointer-events: auto;
  z-index: 1002;
  transform: none;
}

.book-details-card.position-above {
  /* transform-origin: bottom center; */
}

.book-details-card.position-below {
  /* transform-origin: top center; */
}

.details-close-btn {
  position: absolute;
  top: 12px;
  right: 12px;
  background: none;
  border: none;
  font-size: 20px;
  color: #999;
  cursor: pointer;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.details-close-btn::before {
  content: '';
  position: absolute;
  top: -16px;
  left: -16px;
  right: -16px;
  bottom: -16px;
  background: transparent;
  pointer-events: auto;
  z-index: -1;
  border-radius: 50%;
}

.details-close-btn:hover {
  background: #f0f0f0;
  color: #333;
}

/* 指向星球的箭头 */
.details-arrow {
  position: absolute;
  width: 0;
  height: 0;
  left: var(--arrow-offset, 50%);
  transform: translateX(-50%);
}

.details-arrow.arrow-up {
  top: -8px;
  border-left: 8px solid transparent;
  border-right: 8px solid transparent;
  border-bottom: 8px solid #ffffff;
  filter: drop-shadow(0 -2px 4px rgba(0,0,0,0.1));
}

.details-arrow.arrow-down {
  bottom: -8px;
  border-left: 8px solid transparent;
  border-right: 8px solid transparent;
  border-top: 8px solid #ffffff;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1));
}

/* 动画效果 */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideIn {
  from { 
    opacity: 0;
    transform: scale(0.95);
  }
  to { 
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes searchPulse {
  0%, 100% { 
    opacity: 0.4; 
    transform: scale(1); 
  }
  50% { 
    opacity: 1; 
    transform: scale(1.2); 
  }
}

@keyframes searchVoidPulse {
  0%, 100% { 
    opacity: 0.6; 
    transform: scale(1); 
  }
  50% { 
    opacity: 0.8; 
    transform: scale(1.05); 
  }
}

@keyframes searchRipple {
  0% {
    opacity: 0.6;
    transform: translate(-50%, -50%) scale(0.8);
  }
  50% {
    opacity: 0.3;
    transform: translate(-50%, -50%) scale(1.2);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.5);
  }
}

/* 动画 */
@keyframes cosmic-float {
  0%, 100% { 
    transform: translateY(0px); 
  }
  33% { 
    transform: translateY(-6px); 
  }
  66% { 
    transform: translateY(-3px); 
  }
}

@keyframes grid-drift {
  0% { transform: translateX(0) translateY(0); }
  100% { transform: translateX(-50px) translateY(-50px); }
}

@keyframes pulse-point {
  0%, 100% { opacity: 0.2; transform: translate(-50%, -50%) scale(1); }
  50% { opacity: 0.3; transform: translate(-50%, -50%) scale(1.1); }
}

@keyframes void-pulse {
  0%, 100% { opacity: 0.8; transform: translate(-50%, -50%) scale(1); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1.02); }
}

@keyframes void-rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes orbit-rotate {
  from { transform: translate(-50%, -50%) rotate(0deg); }
  to { transform: translate(-50%, -50%) rotate(360deg); }
}

@keyframes node-orbit {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes float-3d {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-6px); }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .books-view {
    padding: 30px 15px;
  }
  
  .page-title {
    font-size: 42px;
  }
  
  .search-console {
    padding: 15px 0;
    margin-bottom: 20px;
  }
  
  .search-input {
    width: 300px;
    padding: 12px 40px 12px 35px;
    font-size: 13px;
  }
  
  .search-filters {
    flex-wrap: wrap;
    gap: 6px;
  }
  
  .filter-btn {
    padding: 6px 16px;
    font-size: 11px;
  }
  
  .universe-3d {
    height: 600px;
  }
  
  .entity-sphere.size-small,
  .entity-sphere.size-medium,
  .entity-sphere.size-large {
    width: 70px;
    height: 70px;
  }
  
  .orbit-system {
    width: 200px;
    height: 200px;
  }
  
  .orbit-node {
    --orbit-radius: 60px !important;
  }
  
  .info-panel {
    width: 260px;
    padding: 15px;
  }
  
  .stats-container {
    flex-direction: column;
    gap: 30px;
  }
  
  .stat-separator {
    width: 50px;
    height: 1px;
  }
}

/* 卡片内容样式 */
.details-header {
  display: flex;
  gap: 12px;
  margin-bottom: 15px;
  padding-bottom: 12px;
  border-bottom: 1px solid #eee;
}

.details-cover {
  flex-shrink: 0;
  width: 60px;
  height: 80px;
}

.details-cover-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 4px;
  filter: grayscale(100%);
}

.details-cover-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f8f8f8 0%, #e8e8e8 100%);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.placeholder-symbol {
  font-size: 18px;
  font-weight: bold;
  color: #666;
}

.details-info {
  flex: 1;
  min-width: 0;
}

.details-title {
  margin: 0 0 6px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  line-height: 1.3;
}

.details-author,
.details-publisher,
.details-isbn {
  margin: 0 0 4px 0;
  font-size: 13px;
  color: #666;
  line-height: 1.4;
}

.details-stats {
  margin-bottom: 15px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.stat-label {
  font-size: 12px;
  color: #999;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-value {
  font-size: 16px;
  font-weight: bold;
  color: #000;
}

.readers-list {
  margin-top: 16px;
}

.readers-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.reader-tag {
  background: #f5f5f5;
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 11px;
  color: #666;
}

.details-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
  position: relative;
  z-index: 10;
}

.action-btn {
  padding: 8px 16px;
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 1px;
  cursor: pointer;
  border: none;
  border-radius: 2px;
  transition: all 0.3s ease;
  position: relative;
  z-index: 10;
  pointer-events: auto;
}

.action-btn::before {
  content: '';
  position: absolute;
  top: -16px;
  left: -16px;
  right: -16px;
  bottom: -16px;
  background: transparent;
  pointer-events: auto;
  z-index: -1;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: #ccc !important;
}

.action-btn.primary {
  background: #000000;
  color: #ffffff;
}

.action-btn.primary:hover:not(:disabled) {
  background: #333333;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.action-btn.connected {
  background: #000000;
  color: #ffffff;
}

.action-btn.connected:hover {
  background: #333333;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

/* 搜索匹配高亮 */
.book-entity.search-matched {
  transform: scale(calc(var(--depth-scale, 1) * 1.3)) !important;
  z-index: 200 !important;
  transition: transform 0.6s cubic-bezier(0.165, 0.84, 0.44, 1) !important;
}

.book-entity.search-matched .entity-sphere {
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.3);
  border: 2px solid #000000;
  animation: spherePulse 2s ease-in-out infinite alternate;
}

.book-entity.search-matched .data-tag {
  background: #ff6b35;
  animation: tagPulse 1.5s ease-in-out infinite;
}

@keyframes searchHighlight {
  0% {
    transform: scale(var(--depth-scale, 1));
  }
  100% {
    transform: scale(calc(var(--depth-scale, 1) * 1.05));
  }
}

@keyframes spherePulse {
  0% {
    box-shadow: 0 0 20px rgba(0, 0, 0, 0.3);
    border-width: 2px;
  }
  100% {
    box-shadow: 0 0 30px rgba(0, 0, 0, 0.5);
    border-width: 3px;
  }
}

@keyframes tagPulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  }
  50% {
    transform: scale(1.1);
    box-shadow: 0 4px 15px rgba(255,107,53,0.4);
  }
}

/* 选中状态的星球显示颜色 */
.book-entity:hover .core-texture,
.book-entity.selected .core-texture {
  filter: none; /* 移除灰度滤镜，显示原始颜色 */
  transition: filter 0.6s cubic-bezier(0.165, 0.84, 0.44, 1);
}

/* 选中状态的球体 - 黑白美学 */
.book-entity.selected .sphere-surface {
  border: 3px solid #000000;
  box-shadow: 0 0 25px rgba(0, 0, 0, 0.2);
  transition: all 0.6s cubic-bezier(0.165, 0.84, 0.44, 1);
}

/* 选中状态的数据标签 - 黑白美学 */
.book-entity.selected .data-tag {
  background: #000000;
  color: #ffffff;
  transform: scale(1.1);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
  border: 2px solid #ffffff;
}

/* 选中状态的轨道系统 - 黑白美学 */
.book-entity.selected .orbit-ring {
  border-color: rgba(0, 0, 0, 0.4);
  border-width: 2px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
}

.book-entity.selected .node-dot {
  background: #000000;
  transform: translate(-50%, -50%) translateX(var(--orbit-radius, 80px)) scale(1.3);
  box-shadow: 0 0 8px rgba(0, 0, 0, 0.3);
}

/* 悬停状态的轻微颜色提示 */
.book-entity:hover .sphere-surface {
  box-shadow: 0 4px 15px rgba(0,0,0,0.15);
}

.book-entity:hover {
  transform: scale(calc(var(--depth-scale, 1) * 1.2)) !important;
  z-index: 100 !important;
  transition: transform 1.5s cubic-bezier(0.165, 0.84, 0.44, 1) !important;
}

.book-entity.search-matched:hover {
  transform: scale(calc(var(--depth-scale, 1) * 1.5)) !important;
  z-index: 300 !important;
}
</style> 
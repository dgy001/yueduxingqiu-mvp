import { reactive } from 'vue'

// 全局设置状态
const settings = reactive({
  showBookCovers: localStorage.getItem('showBookCovers') !== 'false', // 默认显示封面
})

// 设置方法
export const useSettings = () => {
  const toggleBookCovers = () => {
    settings.showBookCovers = !settings.showBookCovers
    localStorage.setItem('showBookCovers', settings.showBookCovers.toString())
  }

  const setShowBookCovers = (value) => {
    settings.showBookCovers = value
    localStorage.setItem('showBookCovers', value.toString())
  }

  return {
    settings,
    toggleBookCovers,
    setShowBookCovers
  }
}

export default settings 
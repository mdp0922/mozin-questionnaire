import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface TabItem {
  path: string
  title: string
  name: string
  query?: Record<string, any>
}

export const useTabsStore = defineStore('tabs', () => {
  const tabs = ref<TabItem[]>([])
  const activeTab = ref('')

  const currentTab = computed(() => {
    return tabs.value.find(t => t.path === activeTab.value)
  })

  function addTab(tab: TabItem) {
    const exists = tabs.value.some(t => t.path === tab.path)
    if (!exists) {
      tabs.value.push(tab)
    }
    activeTab.value = tab.path
  }

  function removeTab(path: string) {
    const index = tabs.value.findIndex(t => t.path === path)
    if (index > -1) {
      tabs.value.splice(index, 1)
      // If removing active tab, switch to previous
      if (activeTab.value === path && tabs.value.length > 0) {
        const newIndex = Math.min(index, tabs.value.length - 1)
        activeTab.value = tabs.value[newIndex].path
      } else if (tabs.value.length === 0) {
        activeTab.value = ''
      }
    }
  }

  function setActiveTab(path: string) {
    activeTab.value = path
  }

  function closeOtherTabs(path: string) {
    tabs.value = tabs.value.filter(t => t.path === path)
    activeTab.value = path
  }

  function closeAllTabs() {
    tabs.value = []
    activeTab.value = ''
  }

  function updateTabTitle(path: string, title: string) {
    const tab = tabs.value.find(t => t.path === path)
    if (tab) {
      tab.title = title
    }
  }

  return {
    tabs,
    activeTab,
    currentTab,
    addTab,
    removeTab,
    setActiveTab,
    closeOtherTabs,
    closeAllTabs,
    updateTabTitle
  }
})

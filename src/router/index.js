import { createRouter, createWebHistory } from 'vue-router'
import { checkSession } from '../services/authService.js'
import LoginView from '../views/LoginView.vue'
import DashboardView from '../views/DashboardView.vue'
import StudiesView from '../views/StudiesView.vue'
import PlanningView from '../views/PlanningView.vue'
import WritingView from '../views/WritingView.vue'
import ToolsView from '../views/ToolsView.vue'
import QuestionsView from '../views/QuestionsView.vue'
import HistoryView from '../views/HistoryView.vue'
import LibraryView from '../views/LibraryView.vue'
import SettingsView from '../views/SettingsView.vue'

const routes = [
  { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
  { path: '/', name: 'home', component: DashboardView },
  { path: '/estudos', name: 'studies', component: StudiesView },
  { path: '/planejamento', name: 'planning', component: PlanningView },
  { path: '/redacao', name: 'writing', component: WritingView },
  { path: '/ferramentas', name: 'tools', component: ToolsView },
  { path: '/questoes', name: 'questions', component: QuestionsView },
  { path: '/historico', name: 'history', component: HistoryView },
  { path: '/biblioteca', name: 'library', component: LibraryView },
  { path: '/configuracoes', name: 'settings', component: SettingsView },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({ history: createWebHistory(), routes, scrollBehavior: () => ({ top: 0 }) })

router.beforeEach(async (to) => {
  if (to.meta.public) {
    if (await checkSession()) return { name: 'home' }
    return true
  }
  if (!await checkSession()) return { name: 'login', query: { next: to.fullPath } }
  return true
})

export default router

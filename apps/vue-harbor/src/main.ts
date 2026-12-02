import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Analytics from './pages/Analytics.vue'
import Board from './pages/Board.vue'
import Dashboard from './pages/Dashboard.vue'
import Orders from './pages/Orders.vue'
import './style.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Dashboard },
    { path: '/orders', component: Orders },
    { path: '/board', component: Board },
    { path: '/analytics', component: Analytics },
  ],
})

createApp(App).use(router).mount('#app')

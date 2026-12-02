import { createRouter, createWebHistory } from 'vue-router'
import { useSessionStore } from '@/stores/session'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/agendar' },
    { path: '/agendar', component: () => import('@/views/public/BookingView.vue'), meta: { title: 'Agendar' } },
    { path: '/agendar/confirmacao', component: () => import('@/views/public/ConfirmationView.vue'), meta: { title: 'Agendamento confirmado' } },
    { path: '/login', component: () => import('@/views/LoginView.vue'), meta: { title: 'Entrar' } },
    {
      path: '/admin',
      component: () => import('@/components/layout/AdminLayout.vue'),
      meta: { admin: true },
      children: [
        { path: '', redirect: '/admin/dashboard' },
        { path: 'dashboard', component: () => import('@/views/admin/DashboardView.vue'), meta: { title: 'Início', admin: true } },
        { path: 'agenda', component: () => import('@/views/admin/AgendaView.vue'), meta: { title: 'Agenda', admin: true } },
        { path: 'agenda/novo', component: () => import('@/views/admin/AppointmentFormView.vue'), meta: { title: 'Novo agendamento', admin: true } },
        { path: 'agenda/:id', component: () => import('@/views/admin/AppointmentDetailView.vue'), meta: { title: 'Agendamento', admin: true } },
        { path: 'agenda/:id/editar', component: () => import('@/views/admin/AppointmentFormView.vue'), meta: { title: 'Editar agendamento', admin: true } },
        { path: 'clientes', component: () => import('@/views/admin/ClientsView.vue'), meta: { title: 'Clientes', admin: true } },
        { path: 'clientes/novo', component: () => import('@/views/admin/ClientFormView.vue'), meta: { title: 'Novo cliente', admin: true } },
        { path: 'clientes/:id', component: () => import('@/views/admin/ClientDetailView.vue'), meta: { title: 'Cliente', admin: true } },
        { path: 'clientes/:id/editar', component: () => import('@/views/admin/ClientFormView.vue'), meta: { title: 'Editar cliente', admin: true } },
        { path: 'clientes/:id/carteira', component: () => import('@/views/admin/WalletView.vue'), meta: { title: 'Carteira', admin: true } },
        { path: 'servicos', component: () => import('@/views/admin/ServicesView.vue'), meta: { title: 'Serviços', admin: true } },
        { path: 'servicos/novo', component: () => import('@/views/admin/ServiceFormView.vue'), meta: { title: 'Novo serviço', admin: true } },
        { path: 'servicos/:id', component: () => import('@/views/admin/ServiceFormView.vue'), meta: { title: 'Editar serviço', admin: true } },
        { path: 'pacotes', component: () => import('@/views/admin/PackagesView.vue'), meta: { title: 'Pacotes', admin: true } },
        { path: 'pacotes/novo', component: () => import('@/views/admin/PackageFormView.vue'), meta: { title: 'Novo pacote', admin: true } },
        { path: 'pacotes/:id', component: () => import('@/views/admin/PackageFormView.vue'), meta: { title: 'Editar pacote', admin: true } },
        { path: 'configuracoes', component: () => import('@/views/admin/SettingsView.vue'), meta: { title: 'Configurações', admin: true } },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const session = useSessionStore()
  if (!session.ready) await session.refresh()
  if (to.meta.admin && !session.email) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.path === '/login' && session.email) return '/admin/dashboard'
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Barber Agenda` : 'Barber Agenda'
})

export default router

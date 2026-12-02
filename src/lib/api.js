export async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.error || 'Não foi possível concluir a operação.')
    error.status = response.status
    throw error
  }
  return data
}

export const api = {
  session: () => request('/api/session'),
  login: (body) => request('/api/login', { method: 'POST', body }),
  logout: () => request('/api/logout', { method: 'POST' }),
  bootstrap: () => request('/api/public/bootstrap'),
  publicServices: () => request('/api/public/services'),
  slots: (services, day) => request(`/api/public/slots?services=${services.join(',')}&day=${day}`),
  book: (body) => request('/api/public/bookings', { method: 'POST', body }),
  dashboard: (date) => request(`/api/admin/dashboard?date=${date}`),
  appointments: (from, to) => request(`/api/admin/appointments?from=${from}&to=${to}`),
  appointment: (id) => request(`/api/admin/appointments/${id}`),
  createAppointment: (body) => request('/api/admin/appointments', { method: 'POST', body }),
  updateAppointment: (id, body) => request(`/api/admin/appointments/${id}`, { method: 'PUT', body }),
  cancelAppointment: (id) => request(`/api/admin/appointments/${id}/cancel`, { method: 'POST' }),
  consume: (lineId) => request(`/api/admin/appointment-services/${lineId}/consume`, { method: 'POST' }),
  clients: (q = '') => request(`/api/admin/clients?q=${encodeURIComponent(q)}`),
  client: (id) => request(`/api/admin/clients/${id}`),
  createClient: (body) => request('/api/admin/clients', { method: 'POST', body }),
  updateClient: (id, body) => request(`/api/admin/clients/${id}`, { method: 'PUT', body }),
  hideClient: (id) => request(`/api/admin/clients/${id}`, { method: 'DELETE' }),
  wallet: (id) => request(`/api/admin/clients/${id}/wallet`),
  sellPackage: (id, body) => request(`/api/admin/clients/${id}/packages`, { method: 'POST', body }),
  grantCredits: (id, body) => request(`/api/admin/clients/${id}/credits`, { method: 'POST', body }),
  reverseMovement: (id, reason) => request(`/api/admin/ledger/${id}/reverse`, { method: 'POST', body: { reason } }),
  services: () => request('/api/admin/services'),
  service: (id) => request(`/api/admin/services/${id}`),
  createService: (body) => request('/api/admin/services', { method: 'POST', body }),
  updateService: (id, body) => request(`/api/admin/services/${id}`, { method: 'PUT', body }),
  packages: () => request('/api/admin/packages'),
  packageModel: (id) => request(`/api/admin/packages/${id}`),
  createPackage: (body) => request('/api/admin/packages', { method: 'POST', body }),
  updatePackage: (id, body) => request(`/api/admin/packages/${id}`, { method: 'PUT', body }),
  settings: () => request('/api/admin/settings'),
  saveBarbershop: (body) => request('/api/admin/settings/barbershop', { method: 'PUT', body }),
  saveHours: (hours) => request('/api/admin/settings/hours', { method: 'PUT', body: { hours } }),
  saveBooking: (body) => request('/api/admin/settings/booking', { method: 'PUT', body }),
  createBreak: (body) => request('/api/admin/breaks', { method: 'POST', body }),
  deleteBreak: (id) => request(`/api/admin/breaks/${id}`, { method: 'DELETE' }),
  createBlock: (body) => request('/api/admin/blocks', { method: 'POST', body }),
  deleteBlock: (id) => request(`/api/admin/blocks/${id}`, { method: 'DELETE' }),
}

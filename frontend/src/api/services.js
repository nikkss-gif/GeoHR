import { apiClient } from './client';

export const authApi = {
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data.data),
  changePassword: (payload) => apiClient.put('/auth/change-password', payload).then((r) => r.data),
  updateNotificationPrefs: (payload) =>
    apiClient.put('/auth/notification-preferences', payload).then((r) => r.data.data),
};

export const dashboardApi = {
  getAdmin: () => apiClient.get('/dashboard/admin').then((r) => r.data.data),
  getEmployee: () => apiClient.get('/dashboard/employee').then((r) => r.data.data),
  getActivities: (params) => apiClient.get('/dashboard/activities', { params }).then((r) => r.data.data),
};

export const employeeApi = {
  list: (params) => apiClient.get('/employees', { params }).then((r) => r.data.data),
  getOne: (id) => apiClient.get(`/employees/${id}`).then((r) => r.data.data),
  create: (payload) => apiClient.post('/employees', payload).then((r) => r.data.data),
  update: (id, payload) => apiClient.put(`/employees/${id}`, payload).then((r) => r.data.data),
  remove: (id, mode = 'deactivate') =>
    apiClient.delete(`/employees/${id}`, { params: { mode } }).then((r) => r.data),
  updateMyProfile: (payload) => apiClient.put('/employees/me/profile', payload).then((r) => r.data.data),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return apiClient
      .post('/employees/me/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data);
  },
  designations: () => apiClient.get('/employees/designations').then((r) => r.data.data),
};

export const departmentApi = {
  list: () => apiClient.get('/departments').then((r) => r.data.data),
  create: (payload) => apiClient.post('/departments', payload).then((r) => r.data.data),
  update: (id, payload) => apiClient.put(`/departments/${id}`, payload).then((r) => r.data.data),
  remove: (id) => apiClient.delete(`/departments/${id}`).then((r) => r.data),
  assignEmployees: (id, employeeIds) =>
    apiClient.post(`/departments/${id}/assign`, { employeeIds }).then((r) => r.data),
};

export const attendanceApi = {
  checkIn: (payload = {}) => apiClient.post('/attendance/check-in', payload).then((r) => r.data.data),
  checkOut: (payload = {}) => apiClient.post('/attendance/check-out', payload).then((r) => r.data.data),
  myAttendance: (params) => apiClient.get('/attendance/me', { params }).then((r) => r.data.data),
  list: (params) => apiClient.get('/attendance', { params }).then((r) => r.data.data),
  monthlyReport: (params) => apiClient.get('/attendance/monthly-report', { params }).then((r) => r.data.data),
  record: (payload) => apiClient.post('/attendance/record', payload).then((r) => r.data.data),
};

export const leaveApi = {
  listTypes: (all = false) =>
    apiClient.get('/leaves/types', { params: all ? { all: 'true' } : {} }).then((r) => r.data.data),
  createType: (payload) => apiClient.post('/leaves/types', payload).then((r) => r.data.data),
  updateType: (id, payload) => apiClient.put(`/leaves/types/${id}`, payload).then((r) => r.data.data),
  myBalances: (year) => apiClient.get('/leaves/my-balances', { params: { year } }).then((r) => r.data.data),
  calendar: (params) => apiClient.get('/leaves/calendar', { params }).then((r) => r.data.data),
  list: (params) => apiClient.get('/leaves', { params }).then((r) => r.data.data),
  apply: (payload) => apiClient.post('/leaves', payload).then((r) => r.data.data),
  review: (id, payload) => apiClient.patch(`/leaves/${id}/review`, payload).then((r) => r.data.data),
  cancel: (id) => apiClient.patch(`/leaves/${id}/cancel`).then((r) => r.data.data),
};

export const payrollApi = {
  listStructures: (params) => apiClient.get('/payroll/salary-structures', { params }).then((r) => r.data.data),
  upsertStructure: (payload) => apiClient.put('/payroll/salary-structures', payload).then((r) => r.data.data),
  list: (params) => apiClient.get('/payroll', { params }).then((r) => r.data.data),
  generate: (payload) => apiClient.post('/payroll/generate', payload).then((r) => r.data.data),
  updateStatus: (id, payload) => apiClient.patch(`/payroll/${id}/status`, payload).then((r) => r.data.data),
  myPayroll: () => apiClient.get('/payroll/me').then((r) => r.data.data),
  downloadPayslipBlob: (id) =>
    apiClient.get(`/payroll/${id}/payslip`, { responseType: 'blob' }).then((r) => r.data),
};

export const documentApi = {
  list: (params) => apiClient.get('/documents', { params }).then((r) => r.data.data),
  upload: (formData) =>
    apiClient
      .post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data),
  downloadBlob: (id) =>
    apiClient.get(`/documents/${id}/download`, { responseType: 'blob' }).then((r) => r.data),
  remove: (id) => apiClient.delete(`/documents/${id}`).then((r) => r.data),
};

export const notificationApi = {
  list: (unreadOnly = false) =>
    apiClient.get('/notifications', { params: unreadOnly ? { unreadOnly: 'true' } : {} }).then((r) => r.data.data),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`).then((r) => r.data.data),
  markAllRead: () => apiClient.patch('/notifications/read-all').then((r) => r.data),
  announce: (payload) => apiClient.post('/notifications/announce', payload).then((r) => r.data),
};

export const reportApi = {
  preview: (params) => apiClient.get('/reports/preview', { params }).then((r) => r.data.data),
  exportCsvBlob: (params) =>
    apiClient.get('/reports/export', { params, responseType: 'blob' }).then((r) => r.data),
};

export const settingsApi = {
  getCompany: () => apiClient.get('/settings/company').then((r) => r.data.data),
  updateCompany: (payload) => apiClient.put('/settings/company', payload).then((r) => r.data.data),
  listHolidays: (year) => apiClient.get('/settings/holidays', { params: { year } }).then((r) => r.data.data),
  createHoliday: (payload) => apiClient.post('/settings/holidays', payload).then((r) => r.data.data),
  deleteHoliday: (id) => apiClient.delete(`/settings/holidays/${id}`).then((r) => r.data),
};

export const orgApi = {
  listCompanies: () => apiClient.get('/org/companies').then((r) => r.data.data),
  getActiveCompany: () => apiClient.get('/org/companies/active').then((r) => r.data.data),
  updateCompany: (id, payload) => apiClient.put(`/org/companies/${id}`, payload).then((r) => r.data.data),
  listDesignations: () => apiClient.get('/org/designations').then((r) => r.data.data),
  createDesignation: (payload) => apiClient.post('/org/designations', payload).then((r) => r.data.data),
  updateDesignation: (id, payload) => apiClient.put(`/org/designations/${id}`, payload).then((r) => r.data.data),
  deleteDesignation: (id) => apiClient.delete(`/org/designations/${id}`).then((r) => r.data),
  listAdvisors: () => apiClient.get('/org/advisors').then((r) => r.data.data),
  createAdvisor: (payload) => apiClient.post('/org/advisors', payload).then((r) => r.data.data),
  verifyAdvisor: (id, verificationStatus) =>
    apiClient.patch(`/org/advisors/${id}/verify`, { verificationStatus }).then((r) => r.data.data),
  getPermissions: () => apiClient.get('/org/roles/permissions').then((r) => r.data.data),
  updatePermission: (payload) => apiClient.put('/org/roles/permissions', payload).then((r) => r.data.data),
  getOrgChart: () => apiClient.get('/org/org-chart').then((r) => r.data.data),
  listProjects: () => apiClient.get('/org/projects').then((r) => r.data.data),
  createProject: (payload) => apiClient.post('/org/projects', payload).then((r) => r.data.data),
  updateProject: (id, payload) => apiClient.put(`/org/projects/${id}`, payload).then((r) => r.data.data),
  assignProjectMembers: (id, employeeIds, role = 'Contributor') =>
    apiClient.post(`/org/projects/${id}/members`, { employeeIds, role }).then((r) => r.data.data),
  deleteProject: (id) => apiClient.delete(`/org/projects/${id}`).then((r) => r.data),
  listJobs: () => apiClient.get('/org/recruitment/jobs').then((r) => r.data.data),
  createJob: (payload) => apiClient.post('/org/recruitment/jobs', payload).then((r) => r.data.data),
  updateJob: (id, payload) => apiClient.put(`/org/recruitment/jobs/${id}`, payload).then((r) => r.data.data),
  addCandidate: (jobId, payload) =>
    apiClient.post(`/org/recruitment/jobs/${jobId}/candidates`, payload).then((r) => r.data.data),
  updateCandidate: (id, payload) =>
    apiClient.patch(`/org/recruitment/candidates/${id}`, payload).then((r) => r.data.data),
};

export function triggerBlobDownload(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

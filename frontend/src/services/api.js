import axios from 'axios';

export const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^(https?:|blob:|data:)/i.test(url)) return url;
  if (API_BASE && url.startsWith('/')) {
    return `${API_BASE}${url}`;
  }
  return url;
}

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('wishora_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl = error?.config?.url || '';
    const isAuthAttempt =
      reqUrl.includes('/api/auth/login') ||
      reqUrl.includes('/api/auth/register') ||
      reqUrl.includes('/api/auth/firebase') ||
      reqUrl.includes('/api/auth/google') ||
      reqUrl.includes('/api/auth/reset-password');
    const isPublicReq = reqUrl.includes('/api/public/');
    if (status === 401 && !isAuthAttempt && !isPublicReq && localStorage.getItem('wishora_token')) {
      localStorage.removeItem('wishora_token');
      localStorage.removeItem('wishora_user');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('wishora:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const wishoraApi = {
  getHealth: () => api.get('/api/health').then((r) => r.data),
  getAuthConfig: () => api.get('/api/auth/config').then((r) => r.data),
  login: (payload) => api.post('/api/auth/login', payload).then((r) => r.data),
  register: (payload) => api.post('/api/auth/register', payload).then((r) => r.data),
  firebaseLogin: (payload) => api.post('/api/auth/firebase', payload).then((r) => r.data),
  googleLogin: (payload) => api.post('/api/auth/google', payload).then((r) => r.data),
  forgotPassword: (payload) => api.post('/api/auth/forgot-password', payload).then((r) => r.data),
  resetPassword: (payload) => api.post('/api/auth/reset-password', payload).then((r) => r.data),
  me: () => api.get('/api/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/api/auth/profile', payload).then((r) => r.data),
  changePassword: (payload) => api.post('/api/auth/change-password', payload).then((r) => r.data),
  claimGuestLinks: (slugs) => api.post('/api/auth/claim-guest', { slugs }).then((r) => r.data),

  getOccasions: () => api.get('/api/occasions').then((r) => r.data),
  getThemes: (params = {}) => api.get('/api/themes', { params }).then((r) => r.data),
  getTheme: (id) => api.get(`/api/themes/${id}`).then((r) => r.data),
  getMusic: () => api.get('/api/music').then((r) => r.data),

  generateAiMessage: (payload) => api.post('/api/ai/generate-message', payload).then((r) => r.data),
  suggestDesign: (payload) => api.post('/api/ai/suggest-design', payload).then((r) => r.data),
  getAiVoices: (language) =>
    api.get('/api/ai/voices', { params: language ? { language } : {} }).then((r) => r.data),
  generateAiVoice: (payload) => api.post('/api/ai/generate-voice', payload).then((r) => r.data),

  uploadMedia: (file, folder = 'photos') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    return api.post('/api/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },

  createGreeting: (payload) => api.post('/api/greetings', payload).then((r) => r.data),
  updateGreeting: (id, payload) => api.put(`/api/greetings/${id}`, payload).then((r) => r.data),
  getGreeting: (id) => api.get(`/api/greetings/${id}`).then((r) => r.data),
  getMyGreetings: () => api.get('/api/greetings/my').then((r) => r.data),
  publishGreeting: (id, payload = {}) => api.post(`/api/greetings/${id}/publish`, payload).then((r) => r.data),
  updateLinkPassword: (id, payload) => api.post(`/api/greetings/${id}/link-password`, payload).then((r) => r.data),
  revokeGreeting: (id) => api.post(`/api/greetings/${id}/revoke`).then((r) => r.data),
  deleteGreeting: (id) => api.delete(`/api/greetings/${id}`).then((r) => r.data),

  generateVideo: (payload) => api.post('/api/videos/generate', payload).then((r) => r.data),
  getVideoJob: (jobUuid) => api.get(`/api/videos/jobs/${jobUuid}`).then((r) => r.data),

  viewPublicGreeting: (slug, password, options = {}) =>
    api
      .get(`/api/public/greetings/${slug}`, {
        params: {
          ...(password ? { password } : {}),
          ...(options.countOpen === false ? { countOpen: false } : {}),
        },
      })
      .then((r) => r.data),
  unlockPublicGreeting: (slug, password, options = {}) =>
    api
      .post(
        `/api/public/greetings/${slug}/unlock`,
        { password },
        { params: options.countOpen === false ? { countOpen: false } : {} }
      )
      .then((r) => r.data),
  recordPublicOpen: (slug, payload) =>
    api.post(`/api/public/greetings/${slug}/open`, payload).then((r) => r.data),
  downloadPublicGreetingFile: (slug, format, password = '') =>
    api.get(`/api/public/greetings/${slug}/download/${format}`, {
      responseType: 'blob',
      timeout: format === 'video.mp4' ? 120000 : 45000,
      headers: password ? { 'X-Greeting-Password': password } : {},
    }),
  downloadOwnedGreetingFile: (id, format) =>
    api.get(`/api/greetings/${id}/download/${format}`, {
      responseType: 'blob',
      timeout: format === 'video.mp4' ? 120000 : 45000,
    }),
  reactToGreeting: (slug, payload) =>
    api.post(`/api/public/greetings/${slug}/reactions`, payload).then((r) => r.data),
  submitRsvp: (slug, payload) =>
    api.post(`/api/public/greetings/${slug}/rsvp`, payload).then((r) => r.data),

  getNotifications: () => api.get('/api/notifications').then((r) => r.data),

  listMessageLinks: () => api.get('/api/message-links').then((r) => r.data),
  createMessageLink: (payload) => api.post('/api/message-links', payload).then((r) => r.data),
  getMessageLinkDetail: (id) => api.get(`/api/message-links/${id}`).then((r) => r.data),
  updateMessageLink: (id, payload) => api.put(`/api/message-links/${id}`, payload).then((r) => r.data),
  deleteMessageLink: (id) => api.delete(`/api/message-links/${id}`).then((r) => r.data),
  replyMessageEntry: (entryId, reply) => api.post(`/api/message-links/entries/${entryId}/reply`, { reply }).then((r) => r.data),
  moderateMessageEntry: (entryId, payload) => api.patch(`/api/message-links/entries/${entryId}`, payload).then((r) => r.data),
  deleteMessageEntry: (entryId) => api.delete(`/api/message-links/entries/${entryId}`).then((r) => r.data),
  getPublicMessageLink: (slug, passcode = '') =>
    api.get(`/api/public/message-links/${slug}`, {
      headers: passcode ? { 'X-Message-Passcode': passcode } : {},
    }).then((r) => r.data),
  submitPublicMessageResponse: (slug, payload, passcode = '') =>
    api.post(`/api/public/message-links/${slug}/responses`, payload, {
      headers: passcode ? { 'X-Message-Passcode': passcode } : {},
    }).then((r) => r.data),
  markNotificationsRead: (payload = null) => {
    const body =
      payload && typeof payload === 'object'
        ? payload
        : payload
        ? { greetingId: payload }
        : {};
    return api.post('/api/notifications/mark-read', body).then((r) => r.data);
  },

  adminOverview: () => api.get('/api/admin/overview').then((r) => r.data),
  adminUsers: (params = {}) => api.get('/api/admin/users', { params }).then((r) => r.data),
  adminBlockUser: (id, reason = '') => api.post(`/api/admin/users/${id}/block`, { reason }).then((r) => r.data),
  adminUnblockUser: (id) => api.post(`/api/admin/users/${id}/unblock`).then((r) => r.data),
  adminGreetings: (params = {}) => api.get('/api/admin/greetings', { params }).then((r) => r.data),
  adminBlockGreeting: (id, reason = '') => api.post(`/api/admin/greetings/${id}/block`, { reason }).then((r) => r.data),
  adminUnblockGreeting: (id) => api.post(`/api/admin/greetings/${id}/unblock`).then((r) => r.data),
  adminDeleteGreeting: (id) => api.delete(`/api/admin/greetings/${id}`).then((r) => r.data),
  adminJobs: () => api.get('/api/admin/jobs').then((r) => r.data),
  adminCreateOccasion: (payload) => api.post('/api/admin/occasions', payload).then((r) => r.data),
  adminCreateTheme: (payload) => api.post('/api/admin/themes', payload).then((r) => r.data),
  adminDeleteTheme: (id) => api.delete(`/api/admin/themes/${id}`).then((r) => r.data),
};

import { api } from './api';
export async function stageImage(id: string, file: File, role: 'cover' | 'figures' = 'figures') {
  const form = new FormData();
  form.set('id', id);
  form.set('role', role);
  form.set('image', file);
  return api<{ url: string }>('/api/assets/stage', { method: 'POST', body: form });
}

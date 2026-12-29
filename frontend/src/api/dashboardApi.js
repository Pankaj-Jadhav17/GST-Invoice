import api from './axiosConfig';

export async function getDashboardSummary() {
  const response = await api.get('/dashboard/summary');
  return response.data;
}

export async function getShopSettings() {
  const response = await api.get('/settings/shop');
  return response.data;
}

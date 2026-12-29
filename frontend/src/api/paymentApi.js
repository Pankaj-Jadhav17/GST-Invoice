import api from './axiosConfig';

export async function recordPayment(invoiceId, payload) {
  const response = await api.post(`/invoices/${invoiceId}/payments`, payload);
  return response.data;
}

export async function getPayments(invoiceId) {
  const response = await api.get(`/invoices/${invoiceId}/payments`);
  return response.data;
}

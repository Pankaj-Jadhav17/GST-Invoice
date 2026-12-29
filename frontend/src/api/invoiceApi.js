import api from './axiosConfig';

export async function getInvoices(status) {
  const params = status && status !== 'ALL' ? { status } : {};
  const response = await api.get('/invoices', { params });
  return response.data;
}

export async function getInvoiceById(id) {
  const response = await api.get(`/invoices/${id}`);
  return response.data;
}

export async function createInvoice(payload) {
  const response = await api.post('/invoices', payload);
  return response.data;
}

export async function deleteInvoice(id) {
  const response = await api.delete(`/invoices/${id}`);
  return response.data;
}

export async function getNextInvoiceNumber(date) {
  const params = date ? { date } : {};
  const response = await api.get('/invoices/next-number', { params });
  return response.data.invoiceNumber;
}

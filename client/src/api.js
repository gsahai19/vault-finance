import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Dashboard
export const fetchDashboard = () => api.get('/dashboard').then(r => r.data);

// Accounts
export const fetchAccounts = () => api.get('/accounts').then(r => r.data);
export const createAccount = (data) => api.post('/accounts', data).then(r => r.data);
export const updateAccount = (id, data) => api.put(`/accounts/${id}`, data).then(r => r.data);
export const deleteAccount = (id) => api.delete(`/accounts/${id}`).then(r => r.data);

// Transactions
export const fetchTransactions = (params) => api.get('/transactions', { params }).then(r => r.data);
export const createTransaction = (data) => api.post('/transactions', data).then(r => r.data);
export const deleteTransaction = (id) => api.delete(`/transactions/${id}`).then(r => r.data);

// Categories
export const fetchCategories = (type) => api.get('/categories', { params: { type } }).then(r => r.data);
export const createCategory = (data) => api.post('/categories', data).then(r => r.data);

// Budgets
export const fetchBudgets = (month, year) => api.get('/budgets', { params: { month, year } }).then(r => r.data);
export const createBudget = (data) => api.post('/budgets', data).then(r => r.data);

// Goals
export const fetchGoals = () => api.get('/goals').then(r => r.data);
export const createGoal = (data) => api.post('/goals', data).then(r => r.data);
export const updateGoal = (id, data) => api.put(`/goals/${id}`, data).then(r => r.data);

// Bills
export const fetchBills = (upcoming) => api.get('/bills', { params: { upcoming } }).then(r => r.data);
export const createBill = (data) => api.post('/bills', data).then(r => r.data);
export const updateBill = (id, data) => api.put(`/bills/${id}`, data).then(r => r.data);

// Investments
export const fetchInvestments = () => api.get('/investments').then(r => r.data);
export const createInvestment = (data) => api.post('/investments', data).then(r => r.data);
export const updateInvestment = (id, data) => api.put(`/investments/${id}`, data).then(r => r.data);
export const deleteInvestment = (id) => api.delete(`/investments/${id}`).then(r => r.data);

// Tax
export const fetchTaxEntries = () => api.get('/tax').then(r => r.data);
export const createTaxEntry = (data) => api.post('/tax', data).then(r => r.data);
export const updateTaxEntry = (id, data) => api.put(`/tax/${id}`, data).then(r => r.data);
export const deleteTaxEntry = (id) => api.delete(`/tax/${id}`).then(r => r.data);

// Properties
export const fetchProperties = () => api.get('/properties').then(r => r.data);
export const createProperty = (data) => api.post('/properties', data).then(r => r.data);
export const updateProperty = (id, data) => api.put(`/properties/${id}`, data).then(r => r.data);
export const deleteProperty = (id) => api.delete(`/properties/${id}`).then(r => r.data);

// Retirement
export const fetchRetirement = () => api.get('/retirement').then(r => r.data);
export const createRetirement = (data) => api.post('/retirement', data).then(r => r.data);
export const updateRetirement = (id, data) => api.put(`/retirement/${id}`, data).then(r => r.data);

export default api;

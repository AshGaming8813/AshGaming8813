import axios from 'axios';

const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

const client = axios.create({
  baseURL: `${BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = {
  // User endpoints
  register: async (name: string, pin: string) => {
    const response = await client.post('/users/register', { name, pin });
    return response.data;
  },

  login: async (userId: string, pin: string) => {
    const response = await client.post('/users/login', { user_id: userId, pin });
    return response.data;
  },

  getUser: async (userId: string) => {
    const response = await client.get(`/users/${userId}`);
    return response.data;
  },

  updateSettings: async (userId: string, settings: any) => {
    const response = await client.put(`/users/${userId}/settings`, settings);
    return response.data;
  },

  // Transaction endpoints
  createTransaction: async (data: {
    user_id: string;
    amount: number;
    type: 'in' | 'out';
    bucket?: string;
    description?: string;
    value_type?: string;
  }) => {
    const response = await client.post('/transactions', data);
    return response.data;
  },

  getTransactions: async (userId: string, days: number = 30) => {
    const response = await client.get(`/transactions/${userId}?days=${days}`);
    return response.data;
  },

  deleteTransaction: async (transactionId: string) => {
    const response = await client.delete(`/transactions/${transactionId}`);
    return response.data;
  },

  // Money Flow
  getMoneyFlow: async (userId: string, period: string = 'month') => {
    const response = await client.get(`/flow/${userId}?period=${period}`);
    return response.data;
  },

  // Buckets
  getBuckets: async (userId: string) => {
    const response = await client.get(`/buckets/${userId}`);
    return response.data;
  },

  // Intelligence
  getIntelligence: async (userId: string) => {
    const response = await client.get(`/intelligence/${userId}`);
    return response.data;
  },

  // Borrow/Lend
  createBorrowLend: async (data: {
    user_id: string;
    person_name: string;
    amount: number;
    type: 'borrow' | 'lend';
    description?: string;
  }) => {
    const response = await client.post('/borrow-lend', data);
    return response.data;
  },

  getBorrowLend: async (userId: string) => {
    const response = await client.get(`/borrow-lend/${userId}`);
    return response.data;
  },

  settleBorrowLend: async (recordId: string) => {
    const response = await client.put(`/borrow-lend/${recordId}/settle`);
    return response.data;
  },

  // Reset
  resetMoney: async (userId: string, resetType: string) => {
    const response = await client.post(`/reset/${userId}?reset_type=${resetType}`);
    return response.data;
  },

  // Story
  getMoneyStory: async (userId: string) => {
    const response = await client.get(`/story/${userId}`);
    return response.data;
  },

  // Khata (Ledger with Interest)
  createKhata: async (data: {
    user_id: string;
    person_name: string;
    principal_amount: number;
    interest_rate: number;
    type: 'given' | 'taken';
    description?: string;
  }) => {
    const response = await client.post('/khata', data);
    return response.data;
  },

  getKhata: async (userId: string) => {
    const response = await client.get(`/khata/${userId}`);
    return response.data;
  },

  settleKhata: async (khataId: string) => {
    const response = await client.put(`/khata/${khataId}/settle`);
    return response.data;
  },

  deleteKhata: async (khataId: string) => {
    const response = await client.delete(`/khata/${khataId}`);
    return response.data;
  },
};

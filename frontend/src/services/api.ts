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

  // Split Expense
  createSplitExpense: async (data: {
    user_id: string;
    title: string;
    total_amount: number;
    participants: Array<{ name: string; phone?: string; amount: number; paid?: boolean; is_me?: boolean }>;
    description?: string;
  }) => {
    const response = await client.post('/split-expense', data);
    return response.data;
  },

  getSplitExpenses: async (userId: string) => {
    const response = await client.get(`/split-expense/${userId}`);
    return response.data;
  },

  settleSplitExpense: async (expenseId: string) => {
    const response = await client.put(`/split-expense/${expenseId}/settle`);
    return response.data;
  },

  markParticipantPaid: async (expenseId: string, participantName: string) => {
    const response = await client.put(`/split-expense/${expenseId}/participant/${participantName}`);
    return response.data;
  },

  // Shared Wallet
  createSharedWallet: async (data: {
    user_id: string;
    name: string;
    members: Array<{ name: string; phone?: string; contribution?: number }>;
    target_amount?: number;
  }) => {
    const response = await client.post('/shared-wallet', data);
    return response.data;
  },

  getSharedWallets: async (userId: string) => {
    const response = await client.get(`/shared-wallet/${userId}`);
    return response.data;
  },

  contributeToWallet: async (walletId: string, memberName: string, amount: number) => {
    const response = await client.put(`/shared-wallet/${walletId}/contribute?member_name=${memberName}&amount=${amount}`);
    return response.data;
  },

  deleteSharedWallet: async (walletId: string) => {
    const response = await client.delete(`/shared-wallet/${walletId}`);
    return response.data;
  },

  // Goals
  createGoal: async (data: {
    user_id: string;
    name: string;
    target_amount: number;
    deadline?: string;
    description?: string;
  }) => {
    const response = await client.post('/goals', data);
    return response.data;
  },

  getGoals: async (userId: string) => {
    const response = await client.get(`/goals/${userId}`);
    return response.data;
  },

  addToGoal: async (goalId: string, amount: number) => {
    const response = await client.put(`/goals/${goalId}/add?amount=${amount}`);
    return response.data;
  },

  deleteGoal: async (goalId: string) => {
    const response = await client.delete(`/goals/${goalId}`);
    return response.data;
  },

  // Loans
  createLoan: async (data: {
    user_id: string;
    lender_name: string;
    principal_amount: number;
    interest_rate: number;
    tenure_months: number;
    emi_amount?: number;
    description?: string;
  }) => {
    const response = await client.post('/loans', data);
    return response.data;
  },

  getLoans: async (userId: string) => {
    const response = await client.get(`/loans/${userId}`);
    return response.data;
  },

  payLoanEmi: async (loanId: string) => {
    const response = await client.put(`/loans/${loanId}/pay-emi`);
    return response.data;
  },

  deleteLoan: async (loanId: string) => {
    const response = await client.delete(`/loans/${loanId}`);
    return response.data;
  },

  // Expense Targets (Budget)
  setExpenseTarget: async (data: {
    user_id: string;
    bucket: string;
    target_amount: number;
    period?: string;
  }) => {
    const response = await client.post('/expense-targets', data);
    return response.data;
  },

  getExpenseTargets: async (userId: string) => {
    const response = await client.get(`/expense-targets/${userId}`);
    return response.data;
  },

  deleteExpenseTarget: async (userId: string, bucket: string) => {
    const response = await client.delete(`/expense-targets/${userId}/${bucket}`);
    return response.data;
  },
};

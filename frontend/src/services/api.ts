import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 班级相关API
export const classApi = {
  getClasses: () => api.get('/classes'),
  createClass: (name: string) => api.post('/classes', { name }),
  deleteClass: (id: number, secretKey: string) => api.delete(`/classes/${id}`, {
    headers: { 'X-Secret-Key': secretKey }
  }),
  downloadTemplate: (classId: number) => 
    api.get(`/classes/${classId}/students/template`, { responseType: 'blob' }),
  importStudents: (classId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/classes/${classId}/students/import`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getStudents: (classId: number) => api.get(`/classes/${classId}/students`),
  addStudent: (classId: number, name: string, studentId: string) => 
    api.post(`/classes/${classId}/students`, { name, student_id: studentId }),
  deleteStudent: (studentId: number) => api.delete(`/students/${studentId}`),
  getLeaderboard: (classId: number) => api.get(`/classes/${classId}/leaderboard`),
};

// 学生相关API
export const studentApi = {
  updatePoints: (studentId: number, operation: string, description?: string, exchangeItemId?: number, pointsChange?: number) =>
    api.post(`/students/${studentId}/points`, { 
      operation, 
      description,
      ...(exchangeItemId && { exchange_item_id: exchangeItemId }),
      ...(pointsChange !== undefined && { points_change: pointsChange })
    }),
};

// 兑换项目相关API
export const exchangeApi = {
  getItems: () => api.get('/exchange-items'),
  createItem: (data: { name: string; description?: string; coins_required: number }) =>
    api.post('/exchange-items', data),
  updateItem: (id: number, data: { name?: string; description?: string; coins_required?: number }) =>
    api.put(`/exchange-items/${id}`, data),
  deleteItem: (id: number) => api.delete(`/exchange-items/${id}`),
};

// 加/扣分规则相关API
export const pointRuleApi = {
  getRules: () => api.get('/point-rules'),
  createRule: (data: { name: string; points_change: number; rule_type: 'add' | 'subtract' }) =>
    api.post('/point-rules', data),
  updateRule: (id: number, data: { name?: string; points_change?: number; rule_type?: 'add' | 'subtract' }) =>
    api.put(`/point-rules/${id}`, data),
  deleteRule: (id: number) => api.delete(`/point-rules/${id}`),
};

// 段位相关API
export const rankApi = {
  getRanks: () => api.get('/ranks'),
  createRank: (data: { name: string; min_points: number; max_points: number; description?: string; color?: string; sort_order?: number }) =>
    api.post('/ranks', data),
  updateRank: (id: number, data: { name?: string; min_points?: number; max_points?: number; description?: string; color?: string; sort_order?: number }) =>
    api.put(`/ranks/${id}`, data),
  deleteRank: (id: number) => api.delete(`/ranks/${id}`),
};

export default api; 
 
import { apiRequest } from "./queryClient";

export const api = {
  // Auth
  login: async (username: string, password: string) => {
    const response = await apiRequest("POST", "/api/auth/login", { username, password });
    return response.json();
  },

  register: async (username: string, email: string, password: string) => {
    const response = await apiRequest("POST", "/api/auth/register", { username, email, password });
    return response.json();
  },

  // Temp Emails
  generateEmail: async () => {
    const response = await apiRequest("POST", "/api/temp-emails/generate");
    return response.json();
  },

  createCustomEmail: async (customName: string) => {
    const response = await apiRequest("POST", "/api/temp-emails/custom", { customName });
    return response.json();
  },

  extendEmail: async (tempEmailId: string) => {
    const response = await apiRequest("POST", `/api/temp-emails/${tempEmailId}/extend`);
    return response.json();
  },

  // Emails
  getEmails: async (tempEmailId: string) => {
    const response = await apiRequest("GET", `/api/emails/${tempEmailId}`);
    return response.json();
  },

  markEmailAsRead: async (emailId: string) => {
    const response = await apiRequest("PATCH", `/api/emails/${emailId}/read`);
    return response.json();
  },

  // Payments
  createPayment: async (planType: string, amount: number) => {
    const response = await apiRequest("POST", "/api/payments/create", { planType, amount });
    return response.json();
  }
};

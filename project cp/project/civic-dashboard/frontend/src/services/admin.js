import API from "./api";

export const adminService = {
  getActivity: async (limit = 100) => {
    const res = await API.get(`/admin/activity?limit=${limit}`);
    return res.data;
  },
  getUsersStats: async () => {
    const res = await API.get("/admin/users-stats");
    return res.data;
  },
  getActivitySummary: async (days = 7) => {
    const res = await API.get(`/admin/activity-summary?days=${days}`);
    return res.data;
  },
};
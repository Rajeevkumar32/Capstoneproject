import API from "./api";

export const complaintService = {
  getMyComplaints: async () => {
    const res = await API.get("/complaints/my");
    return res.data;
  },
  getAllComplaints: async () => {
    const res = await API.get("/complaints/all");
    return res.data;
  },
  createComplaint: async (formData) => {
    const res = await API.post("/complaints/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },
  updateStatus: async (id, status) => {
    const res = await API.put(`/complaints/${id}/status`, { status });
    return res.data;
  },
  deleteComplaint: async (id) => {
    const res = await API.delete(`/complaints/${id}`);
    return res.data;
  },
  withdrawComplaint: async (id) => {
    const res = await API.delete(`/complaints/${id}/withdraw`);
    return res.data;
  },
};
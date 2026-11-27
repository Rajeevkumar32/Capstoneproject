import API from "./api";

export const departmentService = {
  listDepartments: async () => {
    const res = await API.get("/departments/list");
    return res.data;
  },
  uploadDepartment: async (department, file) => {
    const formData = new FormData();
    formData.append("department", department);
    formData.append("file", file);
    const res = await API.post("/departments/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },
  getDepartmentDatasets: async (name) => {
    const res = await API.get(`/departments/${name}/datasets`);
    return res.data;
  },
  getDepartmentAnalytics: async (name) => {
    const res = await API.get(`/departments/${name}/analytics`);
    return res.data;
  },
  deleteDepartmentDataset: async (id) => {
    const res = await API.delete(`/departments/datasets/${id}`);
    return res.data;
  },
  getSingleDatasetAnalytics: async (id) => {
    const res = await API.get(`/departments/datasets/${id}/analytics`);
    return res.data;
  },
};
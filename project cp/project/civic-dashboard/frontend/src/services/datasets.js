import API from "./api";

export const datasetService = {
  uploadDataset: async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await API.post("/datasets/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  getAnalytics: async (datasetId) => {
    const res = await API.get(`/datasets/${datasetId}/analytics`);
    return res.data;
  },
};
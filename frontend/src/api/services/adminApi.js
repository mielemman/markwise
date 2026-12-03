import api from "../client";

export const adminApi = {
  async getStats() {
    const { data } = await api.get("/admin/stats");
    return data;
  },

  async getUsers() {
    const { data } = await api.get("/admin/users");
    return data;
  },

  async updateUser(userId, changes) {
    const { data } = await api.patch(`/admin/users/${userId}`, changes);
    return data;
  },
};

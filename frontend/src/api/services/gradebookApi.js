import api from "../client";

export const gradebookApi = {

    // One assessment's gradebook: its roster and only its own scans.
    async getForTemplate(templateId) {
        const { data } = await api.get(
            `/scans/template/${templateId}/gradebook`
        );

        return data;
    },

    async getSemester(classroomId) {
        const { data } = await api.get(
            `/classrooms/${classroomId}/semester-gradebook`
        );

        return data;
    },

    async deleteScan(scanId) {
        const { data } = await api.delete(
            `/scans/${scanId}`
        );

        return data;
    },

};
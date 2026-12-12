import apiClient from "./apiClient.ts";

export const getAllIncidents = async (_userId?: string) => {
    const response = await apiClient.get('/incidents');
    return response.data;
}

export const getIncidentsByMonitorId = async (monitorId: string) => {
    const response = await apiClient.get('/incidents');
    const all = Array.isArray(response.data) ? response.data : [];
    return all.filter((inc: any) => String(inc.monitorId) === String(monitorId));
}

export const getIncidentById = async (id: string) => {
    const response = await apiClient.get(`/incidents/${id}`);
    return response.data;
}

export const createIncident = async (data: any) => {
    const response = await apiClient.post('/incidents', data);
    return response.data;
}

export const updateIncident = async (id: string, data: any) => {
    const response = await apiClient.patch(`/incidents/${id}`, data);
    return response.data;
}

export const deleteIncident = async (id: string) => {
    const response = await apiClient.delete(`/incidents/${id}`);
    return response.data;
}

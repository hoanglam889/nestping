import apiClient from "./apiClient.ts";

export const getChecksByMonitorId = async(monitorId: string) => {
    const response =  await apiClient.get(`/monitor-checks?monitorId=${monitorId}`);
    return response.data;
}

export const createMonitorCheck = async(monitorId: string) => {
    const response = await apiClient.post(`/monitor-checks/${monitorId}`);
    return response.data;
}

import apiClient from "./apiClient.ts";

export const getChecksByMonitorId = async(monitorId: string) => {
    const response =  await apiClient.get(`/monitor-checks?monitorId=${monitorId}`);
    return response.data;
}

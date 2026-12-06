import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Monitor, Incident } from '@/types';
import { monitors as initialMonitors, incidents as initialIncidents } from '@/data/mockData';
import {
  getAllMonitors,
  createMonitor as createMonitorService,
  updateMonitor as updateMonitorService,
  deleteMonitor as deleteMonitorService,
  togglePauseMonitor as togglePauseMonitorService,
} from '../services/monitorService.ts';
import { getAllIncidents } from '../services/incidentService';
import { useAuthUser } from '@/hooks/useAuthUser';

interface MonitoringStats {
  totalMonitors: number;
  operational: number;
  degraded: number;
  down: number;
  paused: number;
  avgUptime: number;
  avgResponseTime: number;
  activeIncidents: number;
  period30dUptime: number;
}

interface MonitoringContextType {
  monitors: Monitor[];
  incidents: Incident[];
  stats: MonitoringStats;
  addMonitor: (monitor: Monitor) => void;
  updateMonitor: (monitor: Monitor) => void;
  deleteMonitor: (id: string) => void;
  togglePauseMonitor: (id: string) => void;
  triggerManualCheck: (id: string) => void;
  resolveIncident: (id: string) => void;
  resetAllData: () => void;
}

const MonitoringContext = createContext<MonitoringContextType | null>(null);

const STORAGE_KEY_MONITORS = 'nestping_monitors_v1';
const STORAGE_KEY_INCIDENTS = 'nestping_incidents_v1';

// Chuẩn hóa dữ liệu Incident từ Backend sang định dạng UI
function normalizeIncident(item: any): Incident {
  const status = item.status === 'OPEN' || item.status === 'active' ? 'active' : 'resolved';
  const startedAt = item.startedAt || new Date().toISOString();
  const resolvedAt = item.resolvedAt ?? undefined;
  const duration =
    item.duration ??
    (item.durationSeconds != null ? Math.max(1, Math.round(item.durationSeconds / 60)) : undefined);

  const defaultTimeline: IncidentEvent[] = [
    {
      id: `${item.id}-created`,
      type: 'incident_created',
      timestamp: startedAt,
      message: item.cause || item.title || 'Incident detected',
    },
    ...(resolvedAt
      ? [
          {
            id: `${item.id}-resolved`,
            type: 'incident_resolved' as const,
            timestamp: resolvedAt,
            message: 'Monitor recovered and incident was resolved.',
          },
        ]
      : []),
  ];

  return {
    id: String(item.id),
    monitorId: String(item.monitorId),
    monitorName: item.monitorName ?? item.monitor?.name ?? `Monitor #${item.monitorId}`,
    title: item.title || 'Downtime detected',
    status,
    startedAt,
    resolvedAt,
    duration,
    timeline: Array.isArray(item.timeline) ? item.timeline : defaultTimeline,
  };
}

export interface IncidentEvent {
  id: string;
  type: IncidentEventType;
  timestamp: string; // ISO date
  message: string;
}

export type IncidentEventType =
  | 'failure_detected'
  | 'threshold_reached'
  | 'incident_created'
  | 'recovery_detected'
  | 'incident_resolved'
  | 'monitoring_resumed';

export function MonitoringProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthUser();
  const userId = user?.id;

  const [monitors, setMonitors] = useState<Monitor[]>([]);

  const [incidents, setIncidents] = useState<Incident[]>(() => {
    // Try to load from localStorage first
    try {
      const saved = localStorage.getItem(STORAGE_KEY_INCIDENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed;
      }
    } catch {
      // ignore
    }
    return initialIncidents;
  });

  // Load monitors from backend with user filtering
  useEffect(() => {
    if (!userId) return;
    getAllMonitors()
      .then((data: any) => {
        // Filter monitors by userId if backend supports it
        const filtered = userId ? data.filter((m: any) => m.userId === userId) : data;
        const formatted = (filtered || []).map((item: any) => ({
          id: String(item.id),
          name: item.name,
          url: item.url,
          status: item.status === 'UP' ? 'operational' : item.status === 'DOWN' ? 'down' : item.status === 'PAUSED' ? 'paused' : 'operational',
          responseTime: item.responseTime || 0,
          uptime: item.uptime,
          checkInterval: item.checkInterval || 60,
          lastChecked: item.lastCheckedAt || new Date().toISOString(),
          createdAt: item.createdAt || new Date().toISOString(),
        }));
        setMonitors(formatted);
      })
      .catch((err: any) => {
        console.error('Lỗi khi tải monitors từ Backend:', err);
      });
  }, [userId]);

  // Load incidents from backend with user filtering
  useEffect(() => {
    if (!userId) return;
    getAllIncidents(userId)
      .then((data: any) => {
        const formatted = Array.isArray(data) ? data.map(normalizeIncident) : [];
        setIncidents(formatted);
      })
      .catch((err) => {
        console.error('Lỗi tải incidents:', err);
      });
  }, [userId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_INCIDENTS, JSON.stringify(incidents));
    } catch {
      // ignore
    }
  }, [incidents]);

  const addMonitor = async (newMon: Monitor) => {
    try {
      const created = await createMonitorService({
        name: newMon.name,
        url: newMon.url,
        userId: userId,
        checkInterval: newMon.checkInterval || 60,
        status: 'UP',
      });
      const formatted: Monitor = {
        id: String(created.id),
        name: created.name,
        url: created.url,
        status: created.status === 'UP' ? 'operational' : created.status === 'DOWN' ? 'down' : created.status === 'PAUSED' ? 'paused' : 'operational',
        responseTime: created.responseTime || 0,
        uptime: created.uptime,
        checkInterval: created.checkInterval || 60,
        lastChecked: created.lastCheckedAt || new Date().toISOString(),
        createdAt: created.createdAt || new Date().toISOString(),
      };
      setMonitors(prev => [formatted, ...prev]);
    } catch (err) {
      console.error('Lỗi khi thêm monitor:', err);
      throw err;
    }
  };

  const updateMonitor = async (updated: Monitor) => {
    try {
      const updatedData = await updateMonitorService(updated.id, {
        name: updated.name,
        url: updated.url,
        checkInterval: updated.checkInterval || 60,
      });
      const formatted: Monitor = {
        id: String(updatedData.id),
        name: updatedData.name,
        url: updatedData.url,
        status: updatedData.status === 'UP' ? 'operational' : updatedData.status === 'DOWN' ? 'down' : updatedData.status === 'PAUSED' ? 'paused' : 'operational',
        responseTime: updatedData.responseTime || 0,
        uptime: updatedData.uptime,
        checkInterval: updatedData.checkInterval || 60,
        lastChecked: updatedData.lastCheckedAt || new Date().toISOString(),
        createdAt: updatedData.createdAt || new Date().toISOString(),
      };
      setMonitors(prev => prev.map(m => (m.id === formatted.id ? formatted : m)));
      // Also update incidents monitorName if changed
      setIncidents(prev =>
        prev.map(i => (i.monitorId === formatted.id ? { ...i, monitorName: formatted.name } : i))
      );
    } catch (err) {
      console.error('Lỗi khi cập nhật monitor:', err);
      throw err;
    }
  };

  const deleteMonitor = async (id: string) => {
    try {
      await deleteMonitorService(id);
      setMonitors(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      console.error('Lỗi khi xóa monitor:', err);
      throw err;
    }
  };

  const togglePauseMonitor = async (id: string) => {
    try {
      const updatedData = await togglePauseMonitorService(id);
      const formatted: Monitor = {
        id: String(updatedData.id),
        name: updatedData.name,
        url: updatedData.url,
        status: updatedData.status === 'UP' ? 'operational' : updatedData.status === 'DOWN' ? 'down' : updatedData.status === 'PAUSED' ? 'paused' : 'operational',
        responseTime: updatedData.responseTime || 0,
        uptime: updatedData.uptime,
        checkInterval: updatedData.checkInterval || 60,
        lastChecked: updatedData.lastCheckedAt || new Date().toISOString(),
        createdAt: updatedData.createdAt || new Date().toISOString(),
      };
      setMonitors(prev =>
        prev.map(m => (m.id === formatted.id ? formatted : m))
      );
    } catch (err) {
      console.error('Lỗi khi toggle pause:', err);
      throw err;
    }
  };

  const triggerManualCheck = (id: string) => {
    setMonitors(prev =>
      prev.map(m => {
        if (m.id !== id) return m;
        return {
          ...m,
          lastChecked: new Date().toISOString(),
          responseTime: m.status === 'down' ? 0 : Math.round(150 + Math.random() * 200),
        };
      })
    );
  };

  const resolveIncident = (id: string) => {
    setIncidents(prev =>
      prev.map(inc => {
        if (inc.id !== id) return inc;
        const now = new Date().toISOString();
        return {
          ...inc,
          status: 'resolved',
          resolvedAt: now,
          duration: Math.max(1, Math.round((Date.now() - new Date(inc.startedAt).getTime()) / 60000)),
          timeline: [
            ...inc.timeline,
            {
              id: `evt-res-${Date.now()}`,
              type: 'recovery_detected',
              timestamp: now,
              message: 'Service check succeeded with HTTP 200.',
            },
            {
              id: `evt-res-final-${Date.now()}`,
              type: 'incident_resolved',
              timestamp: now,
              message: 'Manual confirmation or automated health check resolved incident.',
            },
          ],
        };
      })
    );
  };

  const resetAllData = () => {
    setMonitors(initialMonitors);
    setIncidents(initialIncidents);
    localStorage.removeItem(STORAGE_KEY_MONITORS);
    localStorage.removeItem(STORAGE_KEY_INCIDENTS);
  };

  // Dynamic calculations
  const operational = monitors.filter(m => m.status === 'operational').length;
  const degraded = monitors.filter(m => m.status === 'degraded').length;
  const down = monitors.filter(m => m.status === 'down').length;
  const paused = monitors.filter(m => m.status === 'paused').length;

  const activeIncidents = incidents.filter(i => i.status === 'active').length;

  const validUptimeMonitors = monitors.filter(m => m.status !== 'paused');
  const avgUptime =
    validUptimeMonitors.length > 0
      ? Number(
          (
            validUptimeMonitors.reduce((acc, m) => acc + m.uptime, 0) / validUptimeMonitors.length
          ).toFixed(2)
        )
      : 100;

  const activeResponseMonitors = monitors.filter(
    m => m.status === 'operational' || m.status === 'degraded'
  );
  const avgResponseTime =
    activeResponseMonitors.length > 0
      ? Math.round(
          activeResponseMonitors.reduce((acc, m) => acc + m.responseTime, 0) /
            activeResponseMonitors.length
        )
      : 248;

  const stats: MonitoringStats = {
    totalMonitors: monitors.length,
    operational,
    degraded,
    down,
    paused,
    avgUptime,
    avgResponseTime,
    activeIncidents,
    period30dUptime: 99.94,
  };

  return (
    //MonitoringContext.Provider gói cục value và phát đi
    <MonitoringContext.Provider
      value={{
        monitors,
        incidents,
        stats,
        addMonitor,
        updateMonitor,
        deleteMonitor,
        togglePauseMonitor,
        triggerManualCheck,
        resolveIncident,
        resetAllData,
      }}
    >
      {children}
    </MonitoringContext.Provider>
  );
}

export function useMonitoring() {
  const context = useContext(MonitoringContext);
  if (!context) {
    throw new Error('useMonitoring must be used within a MonitoringProvider');
  }
  return context;
}

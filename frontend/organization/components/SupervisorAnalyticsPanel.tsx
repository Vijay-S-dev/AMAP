'use client';

/**
 * Supervisor Operational Analytics & Throughput Panel (§ 15, § 16, § 20).
 * Displays real-time operational efficiency, assistance resolution speed,
 * and plant assembly throughput metrics.
 */

import React, { useEffect, useState } from 'react';
import { api } from '@/shared/api/client';

interface SupervisorAnalyticsPanelProps {
  analytics: {
    tasks_assigned_count: number;
    tasks_completed_count: number;
    tasks_in_progress_count: number;
    average_task_duration_minutes: number | null;
    workflow_completion_rate: number | null;
    total_assistance_requests: number;
    resolved_assistance_requests: number;
    average_resolution_time_minutes: number | null;
    emergency_stops_count: number;
  };
}

export function SupervisorAnalyticsPanel() {
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [analytics, setAnalytics] = useState<SupervisorAnalyticsPanelProps['analytics'] | null>(null);
  const [error, setError] = useState('');
  const invalid = Boolean(start && end && start > end);
  useEffect(() => {
    let active = true;
    let busy = false;
    setAnalytics(null);
    setError('');
    if (invalid) return;
    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const data = await api.getSupervisorAnalytics(start, end);
        if (active) { setAnalytics(data); setError(''); }
      } catch {
        if (active) setError('Could not refresh operational analytics.');
      } finally {
        busy = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 8000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [start, end, invalid]);
  return (
    <div className="glass-panel" style={{ padding: '1.75rem', borderRadius: '18px' }}>
      <fieldset style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <legend>Activity period (UTC)</legend>
        <label>Start date <input type="date" value={start} max={end || undefined} onChange={e => setStart(e.target.value)} /></label>
        <label>End date <input type="date" value={end} min={start || undefined} onChange={e => setEnd(e.target.value)} /></label>
      </fieldset>
      {invalid ? <p role="alert">Start date must be on or before end date.</p>
        : error ? <p role="alert">{error}</p> : !analytics ? <p role="status">Loading analytics…</p> : null}
      {analytics && !invalid && !error && <>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: 'var(--admin-purple)' }}>📊</span> Plant Operational Analytics & Throughput
        </h2>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Organization totals from task assignments, assistance requests and execution events
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
        {/* Completion Rate */}
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Task Assignment Completion Rate
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--org-emerald)', marginTop: '0.25rem' }}>
            {analytics.workflow_completion_rate ?? '—'}%
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {analytics.tasks_completed_count} of {analytics.tasks_assigned_count} dispatched tasks finished
          </span>
        </div>

        {/* Avg Task Duration */}
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Avg Assembly Cycle Duration
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--worker-cyan)', marginTop: '0.25rem' }}>
            {analytics.average_task_duration_minutes ?? '—'} <span style={{ fontSize: '1.2rem', fontWeight: 500 }}>mins</span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Completed assignments with recorded start and finish times
          </span>
        </div>

        {/* Assistance Resolution Time */}
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Assistance Resolution Speed
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--accent-amber)', marginTop: '0.25rem' }}>
            {analytics.average_resolution_time_minutes ?? '—'} <span style={{ fontSize: '1.2rem', fontWeight: 500 }}>mins</span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {analytics.resolved_assistance_requests} of {analytics.total_assistance_requests} requests closed
          </span>
        </div>

        {/* Safety & Emergency Stoppages */}
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Software Emergency Stops
          </span>
          <div
            style={{
              fontSize: '2.2rem',
              fontWeight: 800,
              color: analytics.emergency_stops_count > 0 ? 'var(--accent-rose)' : 'var(--text-primary)',
              marginTop: '0.25rem',
            }}
          >
            {analytics.emergency_stops_count}
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Recorded emergency-stop events
          </span>
        </div>
      </div>
      </>}
    </div>
  );
}

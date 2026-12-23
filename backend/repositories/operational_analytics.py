from uuid import UUID

from app.database import get_db_connection
from models.analytics_period import AnalyticsPeriod
from models.supervisor import SupervisorAnalytics


def operational_analytics(organization_id: UUID, period: AnalyticsPeriod | None = None) -> SupervisorAnalytics:
    bounds = (period.start, period.end) if period else (None, None)
    params = (organization_id, *bounds)
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT count(*), count(*) FILTER (WHERE a.status='completed'),
                       count(*) FILTER (WHERE a.status='in_progress'),
                       count(*) FILTER (WHERE a.status='assigned'),
                       avg(extract(epoch FROM a.completed_at-a.started_at)/60)
                         FILTER (WHERE a.status='completed')
                FROM worker_task_assignments a JOIN tasks t ON t.id=a.task_id
                WHERE t.organization_id=%s
                  AND a.assigned_at >= coalesce(%s::timestamptz, '-infinity')
                  AND a.assigned_at < coalesce(%s::timestamptz, 'infinity')
            """, params)
            assigned, completed, in_progress, pending, duration = cur.fetchone()
            cur.execute("""
                SELECT count(*), count(*) FILTER (WHERE status='resolved'),
                       avg(extract(epoch FROM resolved_at-requested_at)/60)
                         FILTER (WHERE status='resolved')
                FROM assistance_requests WHERE organization_id=%s
                  AND requested_at >= coalesce(%s::timestamptz, '-infinity')
                  AND requested_at < coalesce(%s::timestamptz, 'infinity')
            """, params)
            requests, resolved, resolution = cur.fetchone()
            cur.execute("""
                SELECT count(*) FROM execution_events
                WHERE organization_id=%s AND event_type='emergency_stop'
                  AND occurred_at >= coalesce(%s::timestamptz, '-infinity')
                  AND occurred_at < coalesce(%s::timestamptz, 'infinity')
            """, params)
            stops = cur.fetchone()[0]
    return SupervisorAnalytics(
        tasks_pending_count=pending, tasks_assigned_count=assigned, tasks_completed_count=completed,
        tasks_in_progress_count=in_progress,
        average_task_duration_minutes=round(duration, 1) if duration is not None else None,
        workflow_completion_rate=round(100 * completed / assigned, 1) if assigned else None,
        total_assistance_requests=requests, resolved_assistance_requests=resolved,
        average_resolution_time_minutes=round(resolution, 1) if resolution is not None else None,
        emergency_stops_count=stops,
    )

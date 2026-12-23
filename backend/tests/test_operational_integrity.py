from datetime import date

import pytest
from fastapi import HTTPException

from app.database import get_db_connection
from models.analytics_period import AnalyticsPeriod
from repositories.operational_analytics import operational_analytics
from services.task_service import TaskService


def test_filtered_assignments_match_utc_cohort():
    with get_db_connection() as conn:
        org, day = conn.execute("""
            SELECT t.organization_id, (a.assigned_at AT TIME ZONE 'UTC')::date
            FROM worker_task_assignments a JOIN tasks t ON t.id=a.task_id
            ORDER BY a.assigned_at LIMIT 1
        """).fetchone()
        total, finished = conn.execute("""
            SELECT count(*), count(*) FILTER (WHERE a.status='completed')
            FROM worker_task_assignments a JOIN tasks t ON t.id=a.task_id
            WHERE t.organization_id=%s AND (a.assigned_at AT TIME ZONE 'UTC')::date=%s
        """, (org, day)).fetchone()
    metrics = operational_analytics(org, AnalyticsPeriod(day, day))
    assert metrics.tasks_assigned_count == total
    assert metrics.tasks_completed_count == finished
    empty = operational_analytics(org, AnalyticsPeriod(date.min, date.min))
    assert empty.tasks_assigned_count == 0
    assert empty.workflow_completion_rate is None
    with pytest.raises(HTTPException) as error:
        AnalyticsPeriod(day, date.min)
    assert error.value.status_code == 422


def test_failed_completion_rolls_back_result(monkeypatch):
    service = TaskService()
    with get_db_connection() as conn:
        assignment, worker, status = conn.execute("""
            SELECT a.id, a.worker_profile_id, a.status FROM worker_task_assignments a
            WHERE a.status IN ('assigned','in_progress') AND NOT EXISTS
              (SELECT 1 FROM task_results r WHERE r.worker_task_assignment_id=a.id)
            ORDER BY a.id LIMIT 1
        """).fetchone()

    def fail_after_result(**kwargs):
        raise RuntimeError('injected status update failure')

    monkeypatch.setattr(service.task_assignments_repo, 'update_status', fail_after_result)
    with pytest.raises(RuntimeError, match='injected status update failure'):
        service.complete_task_assignment(assignment, worker, outcome='cancelled')
    assert service.task_results_repo.get_by_worker_task_assignment_id(assignment) is None
    assert service.task_assignments_repo.get_by_id(assignment)['status'] == status

from datetime import date, datetime, time, timedelta, timezone

from fastapi import HTTPException


class AnalyticsPeriod:
    """Inclusive UTC calendar dates for operational activity cohorts."""

    def __init__(self, start_date: date | None = None, end_date: date | None = None):
        if start_date and end_date and start_date > end_date:
            raise HTTPException(422, "Start date must be on or before end date.")
        if end_date == date.max:
            raise HTTPException(422, "End date is outside the supported range.")
        self.start = datetime.combine(start_date, time.min, timezone.utc) if start_date else None
        self.end = datetime.combine(end_date + timedelta(days=1), time.min, timezone.utc) if end_date else None

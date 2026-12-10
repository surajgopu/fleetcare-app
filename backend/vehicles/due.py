import calendar
from datetime import date
from django.utils import timezone
from jobs.models import JobType
from records.models import ServiceRecord

def add_months(day,n):
    y,m=divmod(day.year*12+day.month-1+n,12)
    return date(y,m+1,min(day.day,calendar.monthrange(y,m+1)[1]))

def due_list(vehicle,odometer=None,today=None):
    today=today or timezone.localdate()
    current=vehicle.current_odometer if odometer is None else odometer
    rows=[]
    for job in JobType.objects.order_by('id'):
        if job.interval_km is None and job.interval_months is None: continue
        last=ServiceRecord.objects.filter(vehicle=vehicle,job_type=job,status='collected').order_by('-collected_on','-id').first()
        km=last.odometer_at_service if last else 0
        day=(last.collected_on or last.scheduled_for) if last else vehicle.registered_on
        nk=km+job.interval_km if job.interval_km else None
        nd=add_months(day,job.interval_months) if job.interval_months else None
        pk=(current-km)/job.interval_km if nk is not None else None
        pt=(today-day).days/max(1,(nd-day).days) if nd else None
        p=max(x for x in [pk,pt] if x is not None)
        reason='both' if pk is not None and pt is not None and ((pk>=1 and pt>=1) or pk==pt) else ('km' if pt is None or (pk is not None and pk>pt) else 'time')
        rows.append(dict(id=job.id,job=job.id,job_name=job.name,name=job.name,standard_cost=str(job.standard_cost),interval_km=job.interval_km,interval_months=job.interval_months,last_done_km=km,last_done_on=day.isoformat(),next_due_km=nk,next_due_date=nd.isoformat() if nd else None,km_remaining=nk-current if nk is not None else None,days_remaining=(nd-today).days if nd else None,progress_km=pk,progress_time=pt,progress=p,due_because=reason,urgency='overdue' if p>=1 else 'soon' if p>=.75 else 'fine'))
    return sorted(rows,key=lambda r:-r['progress'])

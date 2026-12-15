from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from fleetcare.utils import error, garage
from decimal import Decimal, InvalidOperation
from django.db.models import Q
from django.shortcuts import get_object_or_404
from .models import JobType
from .serializers import JobSerializer
from records.models import ServiceRecord
from .pagination import Pages
CATEGORIES = [
    'Periodic Service',
    'Brakes & Suspension',
    'Electrical & Battery',
    'Body & Detailing',
    'Tyres & Alignment',
    'Vehicle Wash',
    'Exterior Cleaning',
    'Interior Cleaning',
]
def visible(u): return JobType.objects.all() if u.is_authenticated else JobType.objects.filter(is_authorised_only=False)



@api_view(['GET'])
def categories(r):
    database_categories = list(
        JobType.objects.order_by('category')
        .values_list('category', flat=True)
        .distinct()
    )

    categories = list(
        dict.fromkeys(CATEGORIES + database_categories)
    )

    return Response(categories)


@api_view(['GET','POST'])
def jobs(r):
    if r.method=='POST':
        if not garage(r.user): return error('Garage access required',403)
        s=JobSerializer(data=r.data); s.is_valid(raise_exception=True); s.save(garage=r.user); return Response(s.data,201)
    p=r.query_params; q=visible(r.user)
    if p.get('is_authorised_only') in ['true','1']:
        if not r.user.is_authenticated: return error('Login required',401)
        q=q.filter(is_authorised_only=True)
    for k in ['category','workshop_name']:
        if p.get(k): q=q.filter(**{k:p[k]})
    if p.get('search'): q=q.filter(Q(name__icontains=p['search'])|Q(workshop_name__icontains=p['search']))
    try:
        for k,lookup in [('rating','rating__gte'),('max_cost','standard_cost__lte')]:
            if p.get(k): q=q.filter(**{lookup:Decimal(p[k])})
    except (InvalidOperation,ValueError): return error('Invalid filter')
    if p.get('scheduled')=='true': q=q.filter(Q(interval_km__isnull=False)|Q(interval_months__isnull=False))
    ordering=p.get('ordering','id'); q=q.order_by(ordering if ordering.lstrip('-') in ['id','name','standard_cost','rating'] else 'id','id')
    pg=Pages(); return pg.get_paginated_response(JobSerializer(pg.paginate_queryset(q,r),many=True).data)


@api_view(['GET','PATCH','DELETE'])
def job(r,pk):
    j=get_object_or_404(visible(r.user),pk=pk)
    if r.method=='GET': return Response(JobSerializer(j).data)
    if not garage(r.user) or j.garage_id!=r.user.id: return error('Not your job',403)
    if r.method=='DELETE': j.delete(); return Response(status=204)
    s=JobSerializer(j,data=r.data,partial=True); s.is_valid(raise_exception=True); s.save(); return Response(s.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def garage_jobs(r):
    if not garage(r.user): return error('Garage access required',403)
    rows=[]
    for j in JobType.objects.filter(garage=r.user):
        d=dict(JobSerializer(j).data); d['image_url']=d.pop('imageUrl'); d['booked_count']=ServiceRecord.objects.filter(job_type=j,status='booked').count(); d['completed_count']=ServiceRecord.objects.filter(job_type=j,status='collected').count(); rows.append(d)
    return Response(rows)



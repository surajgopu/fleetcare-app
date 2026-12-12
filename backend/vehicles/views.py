from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from fleetcare.utils import error, garage
from django.shortcuts import get_object_or_404
from .models import Vehicle
from .serializers import VehicleSerializer
from .due import due_list
from fleetcare.permissions import IsOwner

@api_view(['GET','POST'])
@permission_classes([IsAuthenticated, IsOwner])
def vehicles(r):
    if r.method=='POST':
        s=VehicleSerializer(data=r.data); s.is_valid(raise_exception=True); s.save(owner=r.user); return Response(s.data,201)
    q=Vehicle.objects.filter(owner=r.user)
    for k in ['make','fuel']:
        if r.query_params.get(k): q=q.filter(**{k:r.query_params[k]})
    return Response([dict(VehicleSerializer(v).data,overdue_count=sum(x['urgency']=='overdue' for x in due_list(v))) for v in q])


@api_view(['GET','PATCH','DELETE'])
@permission_classes([IsAuthenticated, IsOwner])
def vehicle(r,pk):
    v=get_object_or_404(Vehicle,pk=pk,owner=r.user)
    if r.method=='GET': return Response(VehicleSerializer(v).data)
    if r.method=='DELETE': v.delete(); return Response(status=204)
    return update_odometer(r,v)


def update_odometer(r,v):
    s=VehicleSerializer(v,data={'current_odometer':r.data.get('current_odometer')},partial=True)
    if not s.is_valid(): return error(str(s.errors['current_odometer'][0]))
    s.save(); return Response(s.data)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated, IsOwner])
def odometer(r,pk): return update_odometer(r,get_object_or_404(Vehicle,pk=pk,owner=r.user))


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsOwner])
def due(r,pk):
    v=get_object_or_404(Vehicle,pk=pk,owner=r.user)
    try: n=int(r.query_params.get('odometer',v.current_odometer)); assert n>=0
    except (ValueError,AssertionError): return error('Invalid odometer')
    return Response(due_list(v,n))




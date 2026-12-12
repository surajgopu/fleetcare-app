from django.urls import path

from . import views
from .owner_dashboard import owner_dashboard


urlpatterns = [

    # OWNER ENDPOINTS

    path(
        'owner/dashboard/',
        owner_dashboard
    ),

    path(
        'records/',
        views.records
    ),

    path(
        'records/<int:pk>/cancel/',
        views.cancel
    ),


    # GARAGE ENDPOINTS

    path(
        'garage/records/',
        views.queue
    ),

    path(
        'garage/records/<int:pk>/status/',
        views.status
    ),

    path(
        'garage/dashboard/',
        views.dashboard
    )
]
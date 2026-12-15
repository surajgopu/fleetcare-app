from . import garage_management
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
urlpatterns += [
    path(
        'garage/overview/',
        garage_management.enhanced_dashboard
    ),
    path(
        'garage/customers/',
        garage_management.customers
    ),
    path(
        'garage/customers/<int:pk>/',
        garage_management.customer_detail
    ),
    path(
        'garage/workshop/',
        garage_management.enhanced_queue
    ),
]

from . import invoices

urlpatterns += [
    path(
        'invoices/',
        invoices.invoice_list
    ),
    path(
        'invoices/<int:pk>/',
        invoices.invoice_detail
    ),
]
from .bulk_booking import bulk_booking

urlpatterns += [
    path(
        'records/bulk/',
        bulk_booking
    ),
]
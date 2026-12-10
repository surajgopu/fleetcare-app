from django.urls import path
from . import views

urlpatterns = [
    path('records/', views.records),
    path('records/<int:pk>/cancel/', views.cancel),
    path('garage/records/', views.queue),
    path('garage/records/<int:pk>/status/', views.status),
    path('garage/dashboard/', views.dashboard),
]

from django.urls import path
from . import views

urlpatterns = [
    path('vehicles/', views.vehicles),
    path('vehicles/<int:pk>/', views.vehicle),
    path('vehicles/<int:pk>/odometer/', views.odometer),
    path('vehicles/<int:pk>/due/', views.due),
]

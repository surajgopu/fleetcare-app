from django.urls import path
from . import views

urlpatterns = [
    path('categories/', views.categories),
    path('jobs/', views.jobs),
    path('jobs/<int:pk>/', views.job),
    path('garage/jobs/', views.garage_jobs),
]

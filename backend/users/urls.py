from django.urls import path
from . import views
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    path('users/register/', views.register),
    path('users/profile/', views.profile),
    path('users/logout/', views.logout),
    path("users/login/", TokenObtainPairView.as_view()),
    path("users/token/refresh/", TokenRefreshView.as_view()),
]

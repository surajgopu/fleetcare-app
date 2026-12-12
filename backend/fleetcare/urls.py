from django.urls import path, include
from django.contrib import admin

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("users.urls")),
    path("api/", include("jobs.urls")),
    path("api/", include("vehicles.urls")),
    path("api/", include("records.urls")),
]

urlpatterns += [
    path('api/', include('notifications.urls')),
]
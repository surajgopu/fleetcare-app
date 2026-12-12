from rest_framework.permissions import BasePermission


class IsOwner(BasePermission):
    message = "Vehicle owner access required."

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.user_type == "owner"
        )


class IsGarage(BasePermission):
    message = "Garage access required."

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.user_type == "garage"
        )
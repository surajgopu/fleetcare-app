from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    user_type=models.CharField(max_length=10,choices=[('owner','Owner'),('garage','Garage')],default='owner')



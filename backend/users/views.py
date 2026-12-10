from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from fleetcare.utils import error, garage
from .models import User
from rest_framework_simplejwt.tokens import RefreshToken

@api_view(['POST'])
def register(r):
    username=str(r.data.get('username','')).strip(); password=r.data.get('password',''); role=r.data.get('user_type','owner')
    if not username or len(username)>150: return Response({'username':['Enter a valid username.']},400)
    if User.objects.filter(username=username).exists(): return Response({'username':['A user with that username already exists.']},400)
    if len(password)<8 or role not in ['owner','garage']: return error('Password must have 8 characters and role must be valid')
    User.objects.create_user(username=username,password=password,email=r.data.get('email',''),user_type=role); return Response({'message':'Account created!'},201)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile(r): return Response(dict(id=r.user.id,username=r.user.username,user_type=r.user.user_type,email=r.user.email))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout(r):
    try: RefreshToken(r.data['refresh']).blacklist()
    except Exception: return error('Invalid refresh token')
    return Response(status=205)



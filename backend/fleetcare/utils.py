from rest_framework.response import Response

def error(msg,code=400): return Response({'detail':msg},status=code)


def garage(u): return u.is_authenticated and u.user_type=='garage'



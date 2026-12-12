import re


def normalize_registration(value):
    return re.sub(r'[\s-]+', '', value).upper()
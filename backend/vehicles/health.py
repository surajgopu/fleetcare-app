from .due import due_list

def get_health_status(score):

    if score is None:
        return 'not_available'

    if score >= 90:
        return 'excellent'

    if score >= 75:
        return 'good'

    if score >= 50:
        return 'needs_attention'

    if score >= 25:
        return 'poor'

    return 'critical'

def calculate_health_summary(rows):

    fine_count = 0
    soon_count = 0
    overdue_count = 0

    for row in rows:

        urgency = row['urgency']

        if urgency == 'fine':
            fine_count += 1

        elif urgency == 'soon':
            soon_count += 1

        elif urgency == 'overdue':
            overdue_count += 1

    total_services = (
        fine_count
        + soon_count
        + overdue_count
    )

    if total_services == 0:

        health_score = None

    else:

        health_score = int(
            (
                (fine_count * 100)
                + (soon_count * 50)
            ) / total_services + 0.5
        )

    health_status = get_health_status(
        health_score
    )

    return {
        'health_score': health_score,
        'health_status': health_status,
        'total_services': total_services,
        'fine_count': fine_count,
        'soon_count': soon_count,
        'overdue_count': overdue_count
    }

def vehicle_health(vehicle, odometer=None, today=None):

    rows = due_list(
        vehicle,
        odometer=odometer,
        today=today
    )

    return calculate_health_summary(rows)
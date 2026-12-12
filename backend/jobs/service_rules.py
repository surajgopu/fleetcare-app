FOUR_WHEELERS = [
    'car',
    'suv',
    'van',
    'truck'
]

TWO_WHEELERS = [
    'motorcycle',
    'scooter'
]

COMBUSTION = [
    'Petrol',
    'Diesel',
    'Hybrid',
    'CNG'
]

SPARK_IGNITION = [
    'Petrol',
    'Hybrid',
    'CNG'
]


def rule(types=None, fuels=None, scheduled=True):

    return {
        'applicable_vehicle_types': list(types or []),
        'applicable_fuels': list(fuels or []),
        'include_in_maintenance': scheduled
    }


SERVICE_RULES = {

    # PERIODIC SERVICE

    'Engine oil and filter change': rule(
        fuels=COMBUSTION
    ),

    'Full periodic service': rule(),

    'Air filter replacement': rule(
        fuels=COMBUSTION
    ),

    'Warranty inspection': rule(),

    'Spark plug replacement': rule(
        fuels=SPARK_IGNITION
    ),

    'Coolant flush': rule(
        fuels=COMBUSTION
    ),

    'Transmission fluid': rule(
        types=FOUR_WHEELERS
    ),

    'Fuel filter replacement': rule(
        fuels=COMBUSTION
    ),

    'Timing belt inspection': rule(
        types=FOUR_WHEELERS,
        fuels=COMBUSTION
    ),

    'Cabin filter': rule(
        types=FOUR_WHEELERS
    ),

    'Chain lubrication': rule(
        types=['motorcycle']
    ),

    'Valve adjustment': rule(
        fuels=COMBUSTION
    ),

    'Engine tune-up': rule(
        fuels=COMBUSTION
    ),

    'Drive belt replacement': rule(
        fuels=COMBUSTION
    ),

    'General inspection': rule(),


    # BRAKES AND SUSPENSION

    'Brake pad replacement': rule(),

    'Brake fluid replacement': rule(),

    'Wheel balancing': rule(),

    'Airbag inspection': rule(
        types=FOUR_WHEELERS
    ),

    'Shock absorber replacement': rule(
        scheduled=False
    ),

    'Brake disc replacement': rule(
        scheduled=False
    ),

    'Suspension inspection': rule(),

    'Steering inspection': rule(),

    'Brake shoe replacement': rule(
        scheduled=False
    ),

    'ABS diagnosis': rule(
        scheduled=False
    ),

    'Wheel bearing replacement': rule(
        scheduled=False
    ),

    'Fork oil service': rule(
        types=TWO_WHEELERS
    ),

    'Brake cleaning': rule(),

    'Alignment inspection': rule(
        types=FOUR_WHEELERS
    ),


    # ELECTRICAL AND BATTERY

    'Battery test': rule(),

    'Battery replacement': rule(
        scheduled=False
    ),

    'ECU remapping': rule(
        fuels=COMBUSTION,
        scheduled=False
    ),

    'Alternator test': rule(
        fuels=COMBUSTION
    ),

    'Starter motor service': rule(
        fuels=COMBUSTION,
        scheduled=False
    ),

    'Headlight replacement': rule(
        scheduled=False
    ),

    'Wiring inspection': rule(),

    'Fuse replacement': rule(
        scheduled=False
    ),

    'Horn repair': rule(
        scheduled=False
    ),

    'Warranty electrical service': rule(
        scheduled=False
    ),

    'Sensor diagnosis': rule(
        scheduled=False
    ),

    'Charging system test': rule(),

    'Wiper motor repair': rule(
        types=FOUR_WHEELERS,
        scheduled=False
    ),


    # BODY AND DETAILING

    'Exterior wash': rule(
        scheduled=False
    ),

    'Interior detailing': rule(
        types=FOUR_WHEELERS,
        scheduled=False
    ),

    'Paint protection': rule(
        scheduled=False
    ),

    'Rust inspection': rule(),

    'Windscreen chip repair': rule(
        types=FOUR_WHEELERS,
        scheduled=False
    ),

    'Airbag replacement': rule(
        types=FOUR_WHEELERS,
        scheduled=False
    ),

    'Polishing': rule(
        scheduled=False
    ),

    'Ceramic coating': rule(
        scheduled=False
    ),

    'Door seal replacement': rule(
        types=FOUR_WHEELERS,
        scheduled=False
    ),

    'Underbody cleaning': rule(
        types=FOUR_WHEELERS,
        scheduled=False
    ),

    'Warranty body repair': rule(
        scheduled=False
    ),

    'Glass treatment': rule(
        types=FOUR_WHEELERS,
        scheduled=False
    )
}
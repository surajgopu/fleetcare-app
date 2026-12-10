from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from users.models import User
from jobs.models import JobType
from vehicles.models import Vehicle
from records.models import ServiceRecord
class Command(BaseCommand):
    def handle(self,*args,**kwargs):
        owner,_=User.objects.get_or_create(username='Devika'); owner.set_password('secret123'); owner.save()
        garage,_=User.objects.get_or_create(username='Suresh',defaults={'user_type':'garage'}); garage.set_password('secret123'); garage.save()
        groups={'Periodic Service':'Engine oil and filter change|Full periodic service|Air filter replacement|Warranty inspection|Spark plug replacement|Coolant flush|Transmission fluid|Fuel filter replacement|Timing belt inspection|Cabin filter|Chain lubrication|Valve adjustment|Engine tune-up|Drive belt replacement|General inspection','Brakes & Suspension':'Brake pad replacement|Brake fluid replacement|Wheel balancing|Airbag inspection|Shock absorber replacement|Brake disc replacement|Suspension inspection|Steering inspection|Brake shoe replacement|ABS diagnosis|Wheel bearing replacement|Fork oil service|Brake cleaning|Alignment inspection','Electrical & Battery':'Battery test|Battery replacement|ECU remapping|Alternator test|Starter motor service|Headlight replacement|Wiring inspection|Fuse replacement|Horn repair|Warranty electrical service|Sensor diagnosis|Charging system test|Wiper motor repair','Body & Detailing':'Exterior wash|Interior detailing|Paint protection|Rust inspection|Windscreen chip repair|Airbag replacement|Polishing|Ceramic coating|Door seal replacement|Underbody cleaning|Warranty body repair|Glass treatment'}
        i=0
        for cat,names in groups.items():
            for name in names.split('|'):
                i+=1; JobType.objects.get_or_create(id=i,defaults=dict(name=name,category=cat,garage=garage,workshop_name='AutoCare Point',standard_cost=500+i*145,interval_km=None if i in range(41,55) else 10000+(i%4)*5000,interval_months=None if i in [3,8,13,18,23,28,43,47,52] else 6+(i%4)*6,rating=3.5+(i%4)*.5,imageUrl=f'https://picsum.photos/seed/job{i}/600/360',is_authorised_only=i in [4,19,27,35,48,52]))
        today=timezone.localdate()
        for plate,make,model,year,km,age in [('TS09 EK 4412','Maruti','Swift',2021,52400,1095),('TS07 AB 1190','Honda','Activa',2023,4100,426)]:
            v,_=Vehicle.objects.get_or_create(registration=plate,defaults=dict(owner=owner,make=make,model=model,year=year,fuel='Petrol',registered_on=today-timedelta(days=age),current_odometer=km))
            j=JobType.objects.get(pk=1); ServiceRecord.objects.get_or_create(vehicle=v,job_type=j,status='collected',odometer_at_service=1000 if model=='Activa' else 39000,defaults=dict(garage=garage,scheduled_for=today-timedelta(days=400 if model=='Activa' else 90),collected_on=today-timedelta(days=400 if model=='Activa' else 90),odometer_at_service=1000 if model=='Activa' else 39000,cost=j.standard_cost,final_cost=j.standard_cost,job_name=j.name,workshop_name=j.workshop_name))
        self.stdout.write(self.style.SUCCESS('FleetCare sample data ready'))

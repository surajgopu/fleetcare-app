# FleetCare V2 — Smart Vehicle Maintenance & Service Management

FleetCare is a full-stack vehicle maintenance and workshop management
application that connects vehicle owners with service providers.

The platform helps vehicle owners manage their vehicles, track maintenance
schedules, book compatible services, monitor service progress, receive
notifications, and download service invoices.

Garage owners can manage service catalogues, customer records, workshop
operations, appointments, and revenue analytics through a dedicated dashboard.

---

## Live Application

- Primary Frontend (Vercel): https://fleetcare-app-lime.vercel.app
- Alternative Frontend (Render): https://fleetcare-app-frontend.onrender.com
- Backend API: https://fleetcare-app.onrender.com/api/jobs/
- GitHub: https://github.com/surajgopu/fleetcare-app

Deployment platforms: Vercel and Render

The Django backend is deployed on Render, and the React frontend is deployed on both Vercel and Render.

Note: The free backend instance may take 50 seconds or longer to respond
after a period of inactivity.

---

## Key Features

### Authentication and Authorization

- User registration and login
- JWT-based authentication
- Access and refresh token management
- Role-based authorization
- Separate owner and garage dashboards
- Independent browser-tab sessions
- Automatic token refresh
- Refresh token blacklisting during logout
- Protected frontend routes
- Backend permission enforcement

### Vehicle Owner Features

- Personalized owner dashboard
- Register and manage multiple vehicles
- Edit vehicle information
- Update vehicle odometer readings
- Duplicate registration number prevention
- Safe vehicle deletion
- Vehicle search, filtering, and sorting
- Vehicle-specific maintenance recommendations
- Maintenance health scores
- Mileage-based and time-based maintenance tracking
- Compatible service recommendations
- Smart service booking
- Booking cancellation
- Automatic service status synchronization
- Upcoming appointment tracking
- Complete service history
- Monthly and yearly service spending
- Maintenance reminders
- In-app notifications
- Downloadable PDF service invoices

### Garage Owner Features

- Dedicated workshop dashboard
- Customer management
- Customer vehicle information
- Customer service history
- Workshop queue management
- Appointment tracking
- Service status management
- Service catalogue management
- Create, edit, and delete service offerings
- Vehicle and fuel compatibility configuration
- Scheduled and on-demand service classification
- Daily and monthly revenue analytics
- Popular service analysis
- Service category analytics
- Completed and cancelled service statistics
- In-app notifications
- Access to completed service invoices

### User Experience

- Responsive React interface
- Mobile-friendly navigation
- Breadcrumb navigation
- Back navigation
- Vehicle-specific icons
- Interactive maintenance health indicators
- Service progress tracking
- Loading skeletons
- Toast notifications
- Confirmation dialogs
- Error boundaries
- Automatic background data synchronization
- Lazy-loaded dashboard components
- Responsive service history tables

---

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React, JavaScript, HTML5, CSS3 |
| Build Tool | Vite |
| Routing | React Router |
| Backend | Python, Django |
| REST API | Django REST Framework |
| Database | SQLite |
| Authentication | Simple JWT |
| Filtering | Django Filter |
| Icons | React Icons |
| Loading Indicators | React Spinners |
| PDF Generation | jsPDF |
| Static Files | WhiteNoise |
| Production Server | Gunicorn |
| Version Control | Git and GitHub |
| Deployment | Vercel and Render |

### Backend Dependencies

- Django 5.2.20
- Django REST Framework 3.18.3
- Django Filter 26.2
- Django REST Framework Simple JWT 5.5.1
- Django CORS Headers 4.9.0
- Gunicorn 27.0.1
- WhiteNoise 6.12.0

Backend dependencies are pinned in `backend/requirements.txt`.

---

## System Architecture

FleetCare follows a modular client-server architecture.

```mermaid
flowchart TD
    A[Vehicle Owner] --> C[Vercel React Frontend]
    B[Garage Owner] --> C
    A --> R[Render React Frontend]
    B --> R
    C -->|HTTPS REST API and JWT| D[Django REST Framework on Render]
    R -->|HTTPS REST API and JWT| D
    D --> E[Authentication and Permissions]
    D --> F[Vehicle Management]
    D --> G[Service Catalogue]
    D --> H[Service Records]
    D --> I[Notifications]
    D --> J[Dashboards and Analytics]
    E --> K[(SQLite Database)]
    F --> K
    G --> K
    H --> K
    I --> K
    J --> K
```

### Frontend

The React frontend is responsible for:

- Rendering the user interface
- Managing authentication sessions
- Handling forms and user interactions
- Sending REST API requests
- Displaying dashboards and analytics
- Synchronizing service information
- Generating downloadable PDF invoices

### Backend

The Django backend is responsible for:

- Authentication and authorization
- Business logic
- Request validation
- Database operations
- Maintenance calculations
- Service compatibility validation
- Service lifecycle management
- Notification generation
- Dashboard analytics

### Database

SQLite stores application users, vehicles, service offerings,
service records, and notifications.

---

## Database Design

FleetCare V2 contains five primary application models.

| Model | Purpose |
|-------|---------|
| User | Stores owner and garage accounts |
| Vehicle | Stores registered vehicle information |
| JobType | Stores available maintenance services |
| ServiceRecord | Stores bookings and completed service information |
| Notification | Stores user-specific in-app notifications |

### Entity Relationships

```mermaid
erDiagram
    USER ||--o{ VEHICLE : owns
    USER ||--o{ JOBTYPE : offers
    USER ||--o{ SERVICERECORD : manages
    USER ||--o{ NOTIFICATION : receives
    VEHICLE ||--o{ SERVICERECORD : has
    JOBTYPE o|--o{ SERVICERECORD : references
    SERVICERECORD o|--o{ NOTIFICATION : generates
```

### User

A custom Django user model extends AbstractUser and supports two roles:

- owner
- garage

### Vehicle

Stores information such as:

- Vehicle registration number
- Brand
- Model
- Vehicle type
- Manufacturing year
- Fuel type
- Registration date
- Current odometer reading
- Vehicle owner

Registration numbers are normalized before storage to prevent duplicate
registrations caused by spaces, hyphens, or letter casing.

Vehicles with existing service records cannot be deleted.

### JobType

Stores service catalogue information, including:

- Service name
- Workshop name
- Service category
- Standard cost
- Mileage interval
- Time interval
- Rating
- Service image
- Authorized-only availability
- Compatible vehicle types
- Compatible fuel types
- Scheduled maintenance classification
- Associated garage

### ServiceRecord

Stores the complete service lifecycle, including:

- Associated vehicle
- Selected service
- Assigned garage
- Appointment date
- Service status
- Quoted cost
- Final service cost
- Odometer reading at service
- Collection date
- Historical service and workshop names

The quoted service cost is preserved when a booking is created.

### Notification

Stores:

- Notification recipient
- Notification type
- Title
- Message
- Associated service record
- Read status
- Creation timestamp
- Read timestamp

Notifications are generated automatically for supported service events.

---

## Project Structure

```text
FleetCare/
|
|-- backend/
|   |-- fleetcare/
|   |   |-- settings.py
|   |   |-- urls.py
|   |   |-- permissions.py
|   |   |-- wsgi.py
|   |
|   |-- users/
|   |   |-- models.py
|   |   |-- serializers.py
|   |   |-- views.py
|   |   |-- urls.py
|   |
|   |-- jobs/
|   |   |-- models.py
|   |   |-- serializers.py
|   |   |-- views.py
|   |   |-- urls.py
|   |   |-- compatibility.py
|   |   |-- service_rules.py
|   |   |-- management/
|   |   |-- migrations/
|   |
|   |-- vehicles/
|   |   |-- models.py
|   |   |-- serializers.py
|   |   |-- views.py
|   |   |-- urls.py
|   |   |-- due.py
|   |   |-- health.py
|   |   |-- utils.py
|   |   |-- migrations/
|   |
|   |-- records/
|   |   |-- models.py
|   |   |-- serializers.py
|   |   |-- views.py
|   |   |-- urls.py
|   |   |-- owner_dashboard.py
|   |   |-- garage_management.py
|   |   |-- invoices.py
|   |   |-- migrations/
|   |
|   |-- notifications/
|   |   |-- models.py
|   |   |-- serializers.py
|   |   |-- views.py
|   |   |-- signals.py
|   |   |-- urls.py
|   |   |-- migrations/
|   |
|   |-- manage.py
|   |-- requirements.txt
|   |-- start.sh
|
|-- frontend/
|   |-- src/
|   |   |-- components/
|   |   |-- hooks/
|   |   |-- utils/
|   |   |-- api.js
|   |   |-- main.jsx
|   |   |-- style.css
|   |
|   |-- .env.example
|   |-- index.html
|   |-- package.json
|   |-- package-lock.json
|   |-- vercel.json
|
|-- .gitignore
|-- .gitattributes
|-- README.md
```

The structure above highlights the main application modules.
Additional migration, configuration, and test files are included
in the repository.

---

## Backend Module Responsibilities

| Module | Responsibility |
|--------|----------------|
| fleetcare | Project configuration, routing and permissions |
| users | Registration, authentication and user profiles |
| jobs | Service catalogue, compatibility and filtering |
| vehicles | Vehicle management and maintenance calculations |
| records | Bookings, workshop operations, dashboards and invoices |
| notifications | Notification generation, read status and reminders |

---

## Maintenance Recommendation Algorithm

FleetCare calculates maintenance requirements dynamically using
mileage-based and time-based service intervals.

No separate maintenance due model is required.

### Mileage-Based Maintenance

The system calculates the next service mileage using:

```text
Next Due Mileage = Last Service Mileage + Service Interval KM
```

Mileage progress is calculated using:

```text
Mileage Progress =
(Current Odometer - Last Service Mileage) / Service Interval KM
```

### Time-Based Maintenance

The system calculates the next service date by adding the configured
number of calendar months to the last completed service date.

```text
Time Progress =
Elapsed Days / Total Days in the Service Interval
```

### Combined Maintenance Progress

When both intervals are available:

```text
Maintenance Progress = max(Mileage Progress, Time Progress)
```

When only one interval exists, the available interval is used.

Services without applicable maintenance intervals are excluded
from scheduled maintenance calculations.

Only collected service records are used as completed maintenance.

### Maintenance Urgency

| Progress | Status |
|----------|--------|
| Below 75% | Fine |
| 75% to below 100% | Due Soon |
| 100% or above | Overdue |

### Example

```text
Last Service Mileage: 20,000 km
Service Interval: 10,000 km
Current Odometer: 28,000 km

Next Due Mileage = 30,000 km

Mileage Progress = (28,000 - 20,000) / 10,000
                 = 0.8
                 = 80%

Maintenance Status = Due Soon
Remaining Distance = 2,000 km
```

---

## Vehicle Maintenance Health Score

The health score represents how well a vehicle is following its
configured maintenance schedule.

Each applicable maintenance service contributes:

- Fine: 100 points
- Due Soon: 50 points
- Overdue: 0 points

```text
Health Score =
((Fine Services * 100) + (Due Soon Services * 50))
/ Total Applicable Scheduled Services
```

The result is rounded to the nearest integer.

| Score | Classification |
|-------|----------------|
| 90-100 | Excellent |
| 75-89 | Good |
| 50-74 | Needs Attention |
| 25-49 | Poor |
| 0-24 | Critical |

If no applicable scheduled services exist, the health score
is unavailable.

This score represents schedule compliance and is not a mechanical
inspection or vehicle safety certification.

---

## Service Compatibility

FleetCare supports the following vehicle types:

- Car
- SUV
- Scooter
- Motorcycle
- Van
- Truck
- Other

Supported fuel categories include:

- Petrol
- Diesel
- Electric
- Hybrid
- CNG

Garage owners can configure which vehicle types and fuel categories
are compatible with a service.

The frontend filters incompatible services during booking.
The backend independently validates compatibility to prevent
invalid bookings through direct API requests.

Services can also be classified as:

- Scheduled maintenance
- On-demand services

Only applicable scheduled services contribute to maintenance
recommendations and vehicle health calculations.

The default compatibility rules and maintenance intervals are
demonstration configurations, not manufacturer-specific recommendations.

---

## Service Lifecycle

```mermaid
flowchart TD
    A[Owner Books Service] --> B[Booked]
    B --> C[In Service]
    B --> D[Cancelled]
    C --> E[Ready for Collection]
    E --> F[Collected]
    F --> G[Service History]
    F --> H[Invoice Available]
    F --> I[Maintenance Recalculation]
```

### Status Transitions

| Current Status | Next Status | Performed By |
|----------------|-------------|--------------|
| Booked | In Service | Assigned garage |
| Booked | Cancelled | Vehicle owner |
| In Service | Ready | Assigned garage |
| Ready | Collected | Assigned garage |

When marking a service ready, the garage must provide a valid
odometer reading and final service cost.

The odometer cannot decrease.

Completed services contribute to service history, maintenance
calculations, spending analytics, and workshop revenue.

---

## Authentication and Security

FleetCare uses JWT-based authentication with Simple JWT.

### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as React Frontend
    participant B as Django Backend
    U->>F: Enter login credentials
    F->>B: POST login request
    B-->>F: Access and refresh tokens
    F->>B: API request with Bearer token
    B-->>F: Authorized response
    F->>B: Refresh expired access token
    B-->>F: New access token
```

### Security Features

- Password hashing through Django authentication
- JWT access tokens with a 15-minute lifetime
- Refresh tokens with a 7-day lifetime
- Refresh token blacklisting on logout
- Role-based backend permissions
- Protected frontend routes
- Object ownership validation
- Request data validation
- Configured CORS origins
- HTTPS redirection in production
- Secure Django cookie settings in production
- Clickjacking protection
- HTTP Strict Transport Security configuration
- Environment-based secret management

Tokens are stored in browser sessionStorage to support independent
sessions in separately opened browser tabs.

This approach is suitable for the demonstration but does not eliminate
the risk of token theft through cross-site scripting.

---

## REST API Documentation

Base URL:

```text
https://fleetcare-app.onrender.com/api/
```

Authenticated requests use:

```http
Authorization: Bearer <access_token>
```

### Authentication APIs

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/users/register/ | Register an account |
| POST | /api/users/login/ | Authenticate user |
| GET | /api/users/profile/ | Retrieve user profile |
| POST | /api/users/token/refresh/ | Refresh access token |
| POST | /api/users/logout/ | Logout and blacklist refresh token |

### Vehicle APIs

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | /api/vehicles/ | List owner vehicles |
| POST | /api/vehicles/ | Register vehicle |
| GET | /api/vehicles/{id}/ | Retrieve vehicle details |
| PATCH | /api/vehicles/{id}/ | Update vehicle details |
| DELETE | /api/vehicles/{id}/ | Delete eligible vehicle |
| PATCH | /api/vehicles/{id}/odometer/ | Update odometer |
| GET | /api/vehicles/{id}/due/ | Retrieve maintenance requirements |

### Service Catalogue APIs

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | /api/jobs/ | List available services |
| GET | /api/jobs/{id}/ | Retrieve service details |

The service catalogue supports filtering, searching, ordering,
and pagination.

Garage-specific catalogue management is also available through
the jobs application.

### Service Record APIs

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | /api/records/ | List owner service records |
| POST | /api/records/ | Create service booking |
| POST | /api/records/{id}/cancel/ | Cancel booked service |
| GET | /api/garage/records/ | Retrieve garage service records |
| PATCH | /api/garage/records/{id}/status/ | Update service status |

### Dashboard and Customer APIs

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | /api/owner/dashboard/ | Owner dashboard |
| GET | /api/garage/dashboard/ | Garage dashboard summary |
| GET | /api/garage/overview/ | Enhanced workshop analytics |
| GET | /api/garage/customers/ | Garage customer list |
| GET | /api/garage/customers/{id}/ | Customer details and history |
| GET | /api/garage/workshop/ | Workshop queue |

### Notification and Reminder APIs

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | /api/notifications/ | List notifications |
| PATCH | /api/notifications/{id}/read/ | Mark notification as read |
| POST | /api/notifications/read-all/ | Mark all notifications as read |
| GET | /api/owner/reminders/ | Retrieve maintenance reminders |

### Invoice APIs

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | /api/invoices/ | List eligible completed service invoices |
| GET | /api/invoices/{id}/ | Retrieve invoice details |

Invoices are accessible only to the associated vehicle owner
and assigned garage.

---

## Notifications and Automatic Synchronization

Notifications are generated for supported service events:

- New booking
- Service started
- Service ready
- Service completed
- Booking cancelled

The frontend periodically retrieves updated information using
a reusable polling hook.

The polling implementation includes:

- Configurable polling intervals
- Request cancellation
- Manual refresh support
- Stale response protection
- Pausing scheduled polling in hidden browser tabs
- Automatic refresh when the browser tab becomes visible

This provides near-real-time updates without requiring WebSockets.

Notifications are delivered within the application.
Email, SMS, and browser push notifications are not implemented.

---

## PDF Service Invoices

FleetCare generates downloadable service invoices using jsPDF.

Invoices contain:

- Unique invoice reference
- Customer information
- Workshop information
- Vehicle details
- Service information
- Appointment and completion dates
- Odometer reading
- Quoted service cost
- Final service cost
- Price adjustment

Invoices become available after the service is collected and
a final cost is recorded.

Both the associated owner and garage can access the invoice.

These documents represent recorded service charges.
They are not GST tax invoices or proof of payment.

---

## Local Installation

### Prerequisites

- Python
- Node.js 22
- npm
- Git

Python 3.14.4 and Node.js 22.14.0 were used during local
V2 development and testing.

### Step 1: Clone the Repository

```powershell
git clone https://github.com/surajgopu/fleetcare-app.git
cd fleetcare-app
```

### Step 2: Backend Setup

Open the first terminal:

```powershell
cd backend
python -m venv env
.\env\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Apply database migrations:

```powershell
python manage.py migrate
```

Initialize demonstration data:

```powershell
python manage.py seed_jobs
```

Run system checks:

```powershell
python manage.py check
```

Run automated tests:

```powershell
python manage.py test
```

Start the backend:

```powershell
python manage.py runserver 8000
```

Backend URL:

```text
http://localhost:8000
```

### Step 3: Frontend Setup

Open a second terminal from the project root:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Ensure the frontend environment file contains:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Frontend URL:

```text
http://localhost:3000
```

### Step 4: Open the Application

Visit:

http://localhost:3000

---

## Demo Credentials

| Role | Username | Password |
|------|----------|----------|
| Vehicle Owner | Devika | secret123 |
| Garage Owner | Suresh | secret123 |

The demonstration dataset contains 54 service offerings,
including 48 publicly visible services.

These accounts are intentionally provided for demonstration purposes.
Do not use real personal information or sensitive vehicle records.

---

## Automated Testing

FleetCare V2 successfully passed 203 automated backend tests
during final local release verification.

| Verification | Result |
|--------------|--------|
| Django system checks | Passed |
| Backend automated tests | 203 passed |
| Database migration consistency | Passed |
| Frontend production build | Passed |
| Python dependency compatibility | Passed |
| Python dependency security audit | No known vulnerabilities reported |
| npm dependency security audit | No known vulnerabilities reported |
| GitHub release | Successful |
| Backend Render deployment | Successful |
| Frontend Render deployment | Successful |
| Frontend Vercel deployment | Successful |
| Vercel API integration | Verified |
| Vercel owner dashboard | Verified |
| Vercel garage dashboard | Verified |

Security audit results reflect the time of release verification.

### Test Coverage Areas

- Authentication and role permissions
- Vehicle registration and validation
- Duplicate registration prevention
- Odometer validation
- Safe vehicle deletion
- Maintenance interval calculations
- Vehicle health calculations
- Service compatibility
- Booking validation
- Service status transitions
- Owner dashboard
- Garage dashboard
- Customer management
- Notification generation
- Notification access control
- Maintenance reminders
- Invoice generation data and access control

### Run Tests

```powershell
cd backend
.\env\Scripts\Activate.ps1
python manage.py test
```

### Build Frontend

```powershell
cd frontend
npm ci
npm run build
```

### Dependency Verification

Backend:

```powershell
python -m pip check
python -m pip_audit
```

Install pip-audit separately in the development environment
if it is not already available.

Frontend:

```powershell
npm audit --omit=dev
```

The automated test count refers to backend tests.
Complete post-deployment browser regression testing remains
pending final confirmation.

---

## Deployment Architecture

```mermaid
flowchart TD
    A[Local Development] --> B[GitHub Repository]
    B --> V[Vercel Primary Frontend]
    B --> C[Render Alternative Frontend]
    B --> D[Render Django Backend]
    F[Users] --> V
    F --> C
    V -->|HTTPS REST API and JWT| D
    C -->|HTTPS REST API and JWT| D
    D --> E[(SQLite Database)]
```

### Backend Deployment

Platform: Render Web Service

| Configuration | Value |
|---------------|-------|
| Branch | main |
| Root Directory | backend |
| Runtime | Python |
| Instance | Free |
| Build Command | pip install -r requirements.txt |
| Start Command | bash start.sh |

Required environment variables:

```env
DEBUG=False
SECRET_KEY=<secure-generated-secret>
FRONTEND_URL=https://fleetcare-app-frontend.onrender.com
VERCEL_FRONTEND_URL=https://fleetcare-app-lime.vercel.app
```

Configure a Python runtime version compatible with the pinned
backend dependencies.

The startup script performs:

1. Database migrations
2. Django configuration checks
3. Demonstration data initialization when the catalogue is empty
4. Static file collection
5. Gunicorn startup

### Primary Frontend Deployment - Vercel

Platform: Vercel Hobby

Live URL: https://fleetcare-app-lime.vercel.app

| Configuration | Value |
|---------------|-------|
| Branch | main |
| Root Directory | frontend |
| Framework Preset | Vite |
| Install Command | npm ci |
| Build Command | npm run build |
| Output Directory | dist |

Environment variable:

```env
VITE_API_BASE_URL=https://fleetcare-app.onrender.com
```

React Router SPA routing is configured in frontend/vercel.json:

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### CORS Configuration

The Django backend supports both deployed frontend origins
through environment variables:

- FRONTEND_URL: Render frontend origin
- VERCEL_FRONTEND_URL: Vercel frontend origin

Both frontends communicate with the same Django REST API
and SQLite database.

Only configured origins are allowed. JWT authentication
and role-based permissions protect authenticated endpoints.

### Alternative Frontend Deployment - Render

Platform: Render Static Site

| Configuration | Value |
|---------------|-------|
| Branch | main |
| Root Directory | frontend |
| Build Command | npm ci && npm run build |
| Publish Directory | dist |

Environment variable:

```env
VITE_API_BASE_URL=https://fleetcare-app.onrender.com
```

React Router rewrite configuration:

```text
Source: /*
Destination: /index.html
Action: Rewrite
```

### Deployment Status

FleetCare V2 was successfully deployed on December 12, 2026.

Release commit:

```text
988d39c - Release FleetCare V2
```

Both original Render deployments succeeded.

Vercel was subsequently integrated as the primary frontend.

Integration commit:

```text
f082183 - Support Vercel frontend with CORS and SPA routing
```

Vercel frontend deployment, API communication, owner login,
garage login and both dashboards were successfully verified.

Complete post-deployment browser regression testing
remains pending final confirmation.

---

## Version Control and Development Workflow

FleetCare V2 was developed using a separate Git branch.

```text
main
  |
  |-- fleetcare-v2
  |     |
  |     |-- Authentication and permissions
  |     |-- Navigation improvements
  |     |-- Automatic synchronization
  |     |-- Vehicle management
  |     |-- Maintenance health and compatibility
  |     |-- Owner dashboard
  |     |-- Garage dashboard and customer management
  |     |-- Notifications and invoices
  |     |-- Frontend optimization
  |     |-- Production security
  |     |-- Deployment configuration
  |
  |-- FleetCare V2 release merge
```

The development branch was tested, committed, pushed to GitHub,
and merged into the main branch.

Both Render services were then deployed using the release commit.

Vercel was subsequently integrated with environment-based
CORS configuration and React Router SPA routing.

---

## Current Limitations

- SQLite data on Render Free is not guaranteed to persist across
  restarts or redeployments.
- The free backend may experience cold-start delays.
- Service synchronization uses polling rather than WebSockets.
- Notifications are available only within the application.
- Demo accounts use publicly documented credentials.
- Maintenance schedules are demonstration configurations.
- Vehicle health scores do not certify mechanical safety.
- Invoices are generated from service records and are not immutable
  financial or tax documents.
- Online payments are not implemented.
- Complete live browser regression testing remains unconfirmed.

FleetCare is currently intended as a portfolio and demonstration
application rather than a commercial production system.

---

## Future Enhancements

- PostgreSQL database integration
- Persistent production database hosting
- WebSocket-based real-time communication
- Email and SMS notifications
- Online payment integration
- Garage ratings and customer reviews
- Manufacturer-specific maintenance schedules
- Vehicle document management
- Workshop inventory management
- Spare parts tracking
- Advanced reporting and analytics
- Automated frontend testing
- GitHub Actions CI/CD pipeline
- Mobile application
- Production monitoring and centralized logging

---

## Learning Outcomes

FleetCare demonstrates practical implementation of:

- Full-stack application development
- REST API design
- Modular Django architecture
- React component development
- Relational database design
- JWT authentication
- Role-based access control
- Object-level authorization
- Business logic implementation
- Database migrations
- Automated backend testing
- Frontend performance optimization
- Responsive interface development
- Git branching and release management
- Cloud deployment

---

## Author

**Gopu Suraj**

Computer Science and Engineering Graduate

GitHub: https://github.com/surajgopu

---

## Acknowledgements

Built using Python, Django, Django REST Framework, React,
Vite, and open-source libraries.

FleetCare V2 is a full-stack portfolio project demonstrating
vehicle maintenance management, workshop operations, secure APIs,
and cloud deployment.
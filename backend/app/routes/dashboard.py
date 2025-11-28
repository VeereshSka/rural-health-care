from flask import Blueprint, jsonify, request
from app import db
from app.models import Patient, Doctor, Appointment, Medicine, AdmissionRecord
from datetime import datetime, timedelta
from sqlalchemy import func

bp = Blueprint('dashboard', __name__, url_prefix='/api/dashboard')

@bp.route('/stats', methods=['GET'])
def get_dashboard_stats():
    """Get overall dashboard statistics"""
    # Patient stats
    total_patients = Patient.query.count()
    critical_patients = Patient.query.filter_by(status='Critical').count()
    
    # Doctor stats
    total_doctors = Doctor.query.count()
    available_doctors = Doctor.query.filter_by(status='Available').count()
    
    # Appointment stats
    today = datetime.utcnow().date()
    today_appointments = Appointment.query.filter_by(date=today).count()
    pending_appointments = Appointment.query.filter_by(status='Scheduled').count()
    completed_appointments = Appointment.query.filter_by(status='Completed').count()
    
    # Medicine stats
    low_stock_medicines = sum(1 for m in Medicine.query.all() if m.get_stock_status() in ['Low Stock', 'Out of Stock'])
    
    # Return flat structure for frontend Dashboard cards
    return jsonify({
        'registered_patients': total_patients,
        'available_workers': available_doctors,
        'consultations': completed_appointments,
        'home_visits': today_appointments,
        # Also include nested structure for detailed views
        'details': {
            'patients': {
                'total': total_patients,
                'critical': critical_patients
            },
            'doctors': {
                'total': total_doctors,
                'available': available_doctors
            },
            'appointments': {
                'today': today_appointments,
                'pending': pending_appointments,
                'completed': completed_appointments
            },
            'pharmacy': {
                'lowStock': low_stock_medicines
            }
        }
    })

@bp.route('/admissions', methods=['GET'])
def get_admission_trends():
    """Get admission trends data"""
    period = request.args.get('period', 'Weekly')
    
    if period == 'Monthly':
        days = 30
    else:
        days = 7
    
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=days-1)
    
    records = AdmissionRecord.query.filter(
        AdmissionRecord.date >= start_date,
        AdmissionRecord.date <= end_date
    ).order_by(AdmissionRecord.date).all()
    
    # Create a complete date range
    result = []
    current_date = start_date
    record_dict = {r.date: r.count for r in records}
    
    while current_date <= end_date:
        if period == 'Weekly':
            day_label = current_date.strftime('%a')
        else:
            day_label = f'D{(current_date - start_date).days + 1}'
        
        result.append({
            'day': day_label,
            'count': record_dict.get(current_date, 0)
        })
        current_date += timedelta(days=1)
    
    return jsonify(result)

@bp.route('/recent-patients', methods=['GET'])
def get_recent_patients():
    """Get recently added patients"""
    limit = request.args.get('limit', 5, type=int)
    patients = Patient.query.order_by(Patient.created_at.desc()).limit(limit).all()
    return jsonify([p.to_dict() for p in patients])

@bp.route('/today-appointments', methods=['GET'])
def get_today_appointments():
    """Get today's appointments"""
    today = datetime.utcnow().date()
    appointments = Appointment.query.filter_by(date=today).order_by(Appointment.time).all()
    return jsonify([a.to_dict() for a in appointments])

@bp.route('/critical-patients', methods=['GET'])
def get_critical_patients():
    """Get patients with critical status"""
    patients = Patient.query.filter(Patient.status.in_(['Critical', 'Warning'])).all()
    return jsonify([p.to_dict() for p in patients])

@bp.route('/location-stats', methods=['GET'])
def get_location_stats():
    """Get statistics by location"""
    locations = ['Mangalore', 'Shivamogga']
    
    stats = {}
    for loc in locations:
        stats[loc] = {
            'doctors': Doctor.query.filter_by(location=loc).count(),
            'availableDoctors': Doctor.query.filter_by(location=loc, status='Available').count(),
            'medicines': Medicine.query.filter_by(location=loc).count()
        }
    
    return jsonify(stats)

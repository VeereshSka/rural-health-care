from flask import Blueprint, request, jsonify
from app import db
from app.models import Doctor

bp = Blueprint('doctors', __name__, url_prefix='/api/doctors')

@bp.route('', methods=['GET'])
def get_doctors():
    """Get all doctors with optional filters"""
    search = request.args.get('search', '').lower()
    specialty = request.args.get('specialty')
    status = request.args.get('status')
    location = request.args.get('location')
    
    query = Doctor.query
    
    if search:
        query = query.filter(
            db.or_(
                Doctor.name.ilike(f'%{search}%'),
                Doctor.specialty.ilike(f'%{search}%')
            )
        )
    
    if specialty and specialty != 'All':
        query = query.filter(Doctor.specialty == specialty)
    
    if status and status != 'All':
        query = query.filter(Doctor.status == status)
    
    if location and location != 'All':
        query = query.filter(Doctor.location == location)
    
    doctors = query.order_by(Doctor.name).all()
    return jsonify([d.to_dict() for d in doctors])

@bp.route('/<string:doctor_id>', methods=['GET'])
def get_doctor(doctor_id):
    """Get a single doctor by ID"""
    doctor = Doctor.query.filter_by(doctor_id=doctor_id).first_or_404()
    return jsonify(doctor.to_dict())

@bp.route('', methods=['POST'])
def create_doctor():
    """Create a new doctor"""
    data = request.get_json()
    
    # Generate unique doctor ID
    last_doctor = Doctor.query.order_by(Doctor.id.desc()).first()
    new_id = f"D{str(int(last_doctor.doctor_id[1:]) + 1).zfill(3)}" if last_doctor else "D001"
    
    doctor = Doctor(
        doctor_id=new_id,
        name=data.get('name'),
        specialty=data.get('specialty'),
        status=data.get('status', 'Available'),
        avatar_url=data.get('avatarUrl'),
        location=data.get('location'),
        phone=data.get('phone'),
        email=data.get('email'),
        experience_years=data.get('experienceYears', 0),
        consultation_fee=data.get('consultationFee', 500)
    )
    
    db.session.add(doctor)
    db.session.commit()
    
    return jsonify(doctor.to_dict()), 201

@bp.route('/<string:doctor_id>', methods=['PUT'])
def update_doctor(doctor_id):
    """Update a doctor"""
    doctor = Doctor.query.filter_by(doctor_id=doctor_id).first_or_404()
    data = request.get_json()
    
    for field in ['name', 'specialty', 'status', 'location', 'phone', 'email']:
        if field in data:
            setattr(doctor, field, data[field])
    
    if 'experienceYears' in data:
        doctor.experience_years = data['experienceYears']
    if 'consultationFee' in data:
        doctor.consultation_fee = data['consultationFee']
    if 'avatarUrl' in data:
        doctor.avatar_url = data['avatarUrl']
    
    db.session.commit()
    
    return jsonify(doctor.to_dict())

@bp.route('/<string:doctor_id>', methods=['DELETE'])
def delete_doctor(doctor_id):
    """Delete a doctor"""
    doctor = Doctor.query.filter_by(doctor_id=doctor_id).first_or_404()
    db.session.delete(doctor)
    db.session.commit()
    
    return jsonify({'message': 'Doctor deleted successfully'})

@bp.route('/<string:doctor_id>/status', methods=['PUT'])
def update_status(doctor_id):
    """Update doctor status"""
    doctor = Doctor.query.filter_by(doctor_id=doctor_id).first_or_404()
    data = request.get_json()
    
    doctor.status = data.get('status', doctor.status)
    db.session.commit()
    
    return jsonify(doctor.to_dict())

@bp.route('/specialties', methods=['GET'])
def get_specialties():
    """Get list of all unique specialties"""
    specialties = db.session.query(Doctor.specialty).distinct().all()
    return jsonify(['All'] + [s[0] for s in specialties])

@bp.route('/locations', methods=['GET'])
def get_locations():
    """Get list of all unique locations"""
    locations = db.session.query(Doctor.location).distinct().all()
    return jsonify(['All'] + [l[0] for l in locations])

@bp.route('/stats', methods=['GET'])
def get_stats():
    """Get doctor statistics"""
    total = Doctor.query.count()
    available = Doctor.query.filter_by(status='Available').count()
    on_call = Doctor.query.filter_by(status='On Call').count()
    busy = Doctor.query.filter_by(status='Busy').count()
    
    return jsonify({
        'total': total,
        'available': available,
        'onCall': on_call,
        'busy': busy
    })

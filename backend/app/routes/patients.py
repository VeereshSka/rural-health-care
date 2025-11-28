from flask import Blueprint, request, jsonify
from app import db
from app.models import Patient, DiagnosisHistory
from datetime import datetime

bp = Blueprint('patients', __name__, url_prefix='/api/patients')

@bp.route('', methods=['GET'])
def get_patients():
    """Get all patients with optional search filter"""
    search = request.args.get('search', '').lower()
    
    query = Patient.query
    
    if search:
        query = query.filter(
            db.or_(
                Patient.name.ilike(f'%{search}%'),
                Patient.patient_id.ilike(f'%{search}%'),
                Patient.room.ilike(f'%{search}%'),
                Patient.phone.ilike(f'%{search}%'),
                Patient.specialist.ilike(f'%{search}%')
            )
        )
    
    patients = query.order_by(Patient.created_at.desc()).all()
    return jsonify([p.to_dict() for p in patients])

@bp.route('/<string:patient_id>', methods=['GET'])
def get_patient(patient_id):
    """Get a single patient by ID"""
    patient = Patient.query.filter_by(patient_id=patient_id).first_or_404()
    return jsonify(patient.to_dict())

@bp.route('', methods=['POST'])
def create_patient():
    """Create a new patient"""
    data = request.get_json()
    
    # Generate unique patient ID
    last_patient = Patient.query.order_by(Patient.id.desc()).first()
    new_id = f"P{str(int(last_patient.patient_id[1:]) + 1).zfill(3)}" if last_patient else "P001"
    
    patient = Patient(
        patient_id=new_id,
        name=data.get('name'),
        age=data.get('age'),
        gender=data.get('gender'),
        room=data.get('room'),
        phone=data.get('phone'),
        address=data.get('address'),
        specialist=data.get('specialist'),
        heart_rate=data.get('heartRate', 80),
        spo2=data.get('spO2', 98),
        temperature=data.get('temperature', 37.0),
        avatar_url=data.get('avatarUrl') or f"https://randomuser.me/api/portraits/{'women' if data.get('gender') == 'Female' else 'men'}/{datetime.now().second}.jpg"
    )
    patient.status = patient.calculate_status()
    
    db.session.add(patient)
    db.session.commit()
    
    return jsonify(patient.to_dict()), 201

@bp.route('/<string:patient_id>', methods=['PUT'])
def update_patient(patient_id):
    """Update a patient"""
    patient = Patient.query.filter_by(patient_id=patient_id).first_or_404()
    data = request.get_json()
    
    # Update fields
    for field in ['name', 'age', 'gender', 'room', 'phone', 'address', 'specialist']:
        if field in data:
            setattr(patient, field, data[field])
    
    # Update vitals
    if 'heartRate' in data:
        patient.heart_rate = data['heartRate']
    if 'spO2' in data:
        patient.spo2 = data['spO2']
    if 'temperature' in data:
        patient.temperature = data['temperature']
    
    patient.status = patient.calculate_status()
    db.session.commit()
    
    return jsonify(patient.to_dict())

@bp.route('/<string:patient_id>', methods=['DELETE'])
def delete_patient(patient_id):
    """Delete a patient"""
    patient = Patient.query.filter_by(patient_id=patient_id).first_or_404()
    db.session.delete(patient)
    db.session.commit()
    
    return jsonify({'message': 'Patient deleted successfully'})

@bp.route('/<string:patient_id>/vitals', methods=['PUT'])
def update_vitals(patient_id):
    """Update patient vitals"""
    patient = Patient.query.filter_by(patient_id=patient_id).first_or_404()
    data = request.get_json()
    
    patient.heart_rate = data.get('heartRate', patient.heart_rate)
    patient.spo2 = data.get('spO2', patient.spo2)
    patient.temperature = data.get('temperature', patient.temperature)
    patient.status = patient.calculate_status()
    
    db.session.commit()
    
    return jsonify(patient.to_dict())

@bp.route('/<string:patient_id>/diagnosis', methods=['POST'])
def add_diagnosis(patient_id):
    """Add diagnosis history to a patient"""
    patient = Patient.query.filter_by(patient_id=patient_id).first_or_404()
    data = request.get_json()
    
    diagnosis = DiagnosisHistory(
        patient_id=patient.id,
        symptoms=data.get('symptoms'),
        conditions=data.get('conditions', []),
        date=datetime.utcnow().date()
    )
    
    db.session.add(diagnosis)
    db.session.commit()
    
    return jsonify(patient.to_dict()), 201

@bp.route('/stats', methods=['GET'])
def get_stats():
    """Get patient statistics"""
    total = Patient.query.count()
    stable = Patient.query.filter_by(status='Stable').count()
    warning = Patient.query.filter_by(status='Warning').count()
    critical = Patient.query.filter_by(status='Critical').count()
    
    return jsonify({
        'total': total,
        'stable': stable,
        'warning': warning,
        'critical': critical
    })

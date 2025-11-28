from flask import Blueprint, request, jsonify
from app import db
from app.models import Appointment
from datetime import datetime

bp = Blueprint('appointments', __name__, url_prefix='/api/appointments')

@bp.route('', methods=['GET'])
def get_appointments():
    """Get all appointments with optional filters"""
    status = request.args.get('status')
    date = request.args.get('date')
    
    query = Appointment.query
    
    if status and status != 'All':
        query = query.filter(Appointment.status == status)
    
    if date:
        query = query.filter(Appointment.date == datetime.strptime(date, '%Y-%m-%d').date())
    
    appointments = query.order_by(Appointment.date.desc(), Appointment.time).all()
    return jsonify([a.to_dict() for a in appointments])

@bp.route('/<string:appointment_id>', methods=['GET'])
def get_appointment(appointment_id):
    """Get a single appointment by ID"""
    appointment = Appointment.query.filter_by(appointment_id=appointment_id).first_or_404()
    return jsonify(appointment.to_dict())

@bp.route('', methods=['POST'])
def create_appointment():
    """Create a new appointment"""
    data = request.get_json()
    
    # Generate unique appointment ID
    last_appointment = Appointment.query.order_by(Appointment.id.desc()).first()
    new_id = f"A{str(int(last_appointment.appointment_id[1:]) + 1).zfill(3)}" if last_appointment else "A001"
    
    appointment = Appointment(
        appointment_id=new_id,
        patient_name=data.get('patientName'),
        doctor_name=data.get('doctorName'),
        date=datetime.strptime(data.get('date'), '%Y-%m-%d').date(),
        time=data.get('time'),
        reason=data.get('reason'),
        status='Scheduled',
        notes=data.get('notes')
    )
    
    db.session.add(appointment)
    db.session.commit()
    
    return jsonify(appointment.to_dict()), 201

@bp.route('/<string:appointment_id>', methods=['PUT'])
def update_appointment(appointment_id):
    """Update an appointment"""
    appointment = Appointment.query.filter_by(appointment_id=appointment_id).first_or_404()
    data = request.get_json()
    
    if 'patientName' in data:
        appointment.patient_name = data['patientName']
    if 'doctorName' in data:
        appointment.doctor_name = data['doctorName']
    if 'date' in data:
        appointment.date = datetime.strptime(data['date'], '%Y-%m-%d').date()
    if 'time' in data:
        appointment.time = data['time']
    if 'reason' in data:
        appointment.reason = data['reason']
    if 'status' in data:
        appointment.status = data['status']
    if 'notes' in data:
        appointment.notes = data['notes']
    
    db.session.commit()
    
    return jsonify(appointment.to_dict())

@bp.route('/<string:appointment_id>', methods=['DELETE'])
def delete_appointment(appointment_id):
    """Delete/Cancel an appointment"""
    appointment = Appointment.query.filter_by(appointment_id=appointment_id).first_or_404()
    db.session.delete(appointment)
    db.session.commit()
    
    return jsonify({'message': 'Appointment cancelled successfully'})

@bp.route('/<string:appointment_id>/status', methods=['PUT'])
def update_status(appointment_id):
    """Update appointment status"""
    appointment = Appointment.query.filter_by(appointment_id=appointment_id).first_or_404()
    data = request.get_json()
    
    appointment.status = data.get('status', appointment.status)
    db.session.commit()
    
    return jsonify(appointment.to_dict())

@bp.route('/today', methods=['GET'])
def get_today_appointments():
    """Get today's appointments"""
    today = datetime.utcnow().date()
    appointments = Appointment.query.filter_by(date=today).order_by(Appointment.time).all()
    return jsonify([a.to_dict() for a in appointments])

@bp.route('/stats', methods=['GET'])
def get_stats():
    """Get appointment statistics"""
    total = Appointment.query.count()
    scheduled = Appointment.query.filter_by(status='Scheduled').count()
    completed = Appointment.query.filter_by(status='Completed').count()
    cancelled = Appointment.query.filter_by(status='Cancelled').count()
    
    today = datetime.utcnow().date()
    today_count = Appointment.query.filter_by(date=today).count()
    
    return jsonify({
        'total': total,
        'scheduled': scheduled,
        'completed': completed,
        'cancelled': cancelled,
        'today': today_count
    })

from app import db
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

class User(db.Model):
    """User model for authentication"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    role = db.Column(db.String(50), default='citizen')  # admin, citizen
    phone = db.Column(db.String(20))
    avatar_url = db.Column(db.String(500))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'email': self.email,
            'name': self.name,
            'role': self.role,
            'phone': self.phone,
            'avatarUrl': self.avatar_url,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'isActive': self.is_active
        }


class Patient(db.Model):
    """Patient model"""
    __tablename__ = 'patients'
    
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.String(20), unique=True, nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    age = db.Column(db.Integer, nullable=False)
    gender = db.Column(db.String(10), nullable=False)
    room = db.Column(db.String(20))
    phone = db.Column(db.String(20))
    address = db.Column(db.Text)
    specialist = db.Column(db.String(100))
    avatar_url = db.Column(db.String(500))
    
    # Vitals
    heart_rate = db.Column(db.Integer, default=80)
    spo2 = db.Column(db.Integer, default=98)
    temperature = db.Column(db.Float, default=37.0)
    status = db.Column(db.String(20), default='Stable')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    diagnosis_history = db.relationship('DiagnosisHistory', backref='patient', lazy='dynamic', cascade='all, delete-orphan')
    appointments = db.relationship('Appointment', backref='patient', lazy='dynamic')
    
    def calculate_status(self):
        """Calculate patient status based on vitals"""
        if (self.heart_rate and (self.heart_rate > 100 or self.heart_rate < 60)) or \
           (self.spo2 and self.spo2 < 94) or \
           (self.temperature and self.temperature > 38.0):
            return 'Critical'
        if (self.heart_rate and self.heart_rate > 90) or \
           (self.spo2 and self.spo2 < 96) or \
           (self.temperature and self.temperature > 37.5):
            return 'Warning'
        return 'Stable'
    
    def to_dict(self):
        return {
            'id': self.patient_id,
            'name': self.name,
            'age': self.age,
            'gender': self.gender,
            'room': self.room,
            'phone': self.phone,
            'address': self.address,
            'specialist': self.specialist,
            'avatarUrl': self.avatar_url,
            'heartRate': self.heart_rate,
            'spO2': self.spo2,
            'temperature': self.temperature,
            'status': self.status,
            'diagnosisHistory': [d.to_dict() for d in self.diagnosis_history.all()],
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }


class DiagnosisHistory(db.Model):
    """Diagnosis history for patients"""
    __tablename__ = 'diagnosis_history'
    
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    date = db.Column(db.Date, default=datetime.utcnow)
    symptoms = db.Column(db.Text, nullable=False)
    conditions = db.Column(db.JSON)  # Store as JSON array
    
    def to_dict(self):
        return {
            'date': self.date.isoformat() if self.date else None,
            'symptoms': self.symptoms,
            'conditions': self.conditions or []
        }


class Doctor(db.Model):
    """Doctor model"""
    __tablename__ = 'doctors'
    
    id = db.Column(db.Integer, primary_key=True)
    doctor_id = db.Column(db.String(20), unique=True, nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    specialty = db.Column(db.String(100), nullable=False)
    status = db.Column(db.String(20), default='Available')  # Available, On Call, Busy
    avatar_url = db.Column(db.String(500))
    location = db.Column(db.String(50), nullable=False)  # Mangalore, Shivamogga
    phone = db.Column(db.String(20))
    email = db.Column(db.String(120))
    experience_years = db.Column(db.Integer, default=0)
    consultation_fee = db.Column(db.Float, default=500.0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    appointments = db.relationship('Appointment', backref='doctor', lazy='dynamic')
    
    def to_dict(self):
        return {
            'id': self.doctor_id,
            'name': self.name,
            'specialty': self.specialty,
            'status': self.status,
            'avatarUrl': self.avatar_url,
            'location': self.location,
            'phone': self.phone,
            'email': self.email,
            'experienceYears': self.experience_years,
            'consultationFee': self.consultation_fee
        }


class Appointment(db.Model):
    """Appointment model"""
    __tablename__ = 'appointments'
    
    id = db.Column(db.Integer, primary_key=True)
    appointment_id = db.Column(db.String(20), unique=True, nullable=False, index=True)
    patient_db_id = db.Column(db.Integer, db.ForeignKey('patients.id'))
    doctor_db_id = db.Column(db.Integer, db.ForeignKey('doctors.id'))
    patient_name = db.Column(db.String(100), nullable=False)
    doctor_name = db.Column(db.String(100), nullable=False)
    date = db.Column(db.Date, nullable=False)
    time = db.Column(db.String(20), nullable=False)
    reason = db.Column(db.Text)
    status = db.Column(db.String(20), default='Scheduled')  # Scheduled, Completed, Cancelled
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.appointment_id,
            'patientName': self.patient_name,
            'doctorName': self.doctor_name,
            'date': self.date.isoformat() if self.date else None,
            'time': self.time,
            'reason': self.reason,
            'status': self.status,
            'notes': self.notes,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }


class Medicine(db.Model):
    """Medicine/Pharmacy inventory model"""
    __tablename__ = 'medicines'
    
    id = db.Column(db.Integer, primary_key=True)
    medicine_id = db.Column(db.String(20), unique=True, nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    brand = db.Column(db.String(100))
    stock = db.Column(db.Integer, default=0)
    price = db.Column(db.Float, default=0.0)
    expiry_date = db.Column(db.Date)
    location = db.Column(db.String(50), nullable=False)  # Mangalore, Shivamogga
    category = db.Column(db.String(100))
    description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def get_stock_status(self):
        if self.stock == 0:
            return 'Out of Stock'
        if self.stock < 20:
            return 'Low Stock'
        return 'In Stock'
    
    def to_dict(self):
        return {
            'id': self.medicine_id,
            'name': self.name,
            'brand': self.brand,
            'stock': self.stock,
            'price': self.price,
            'expiryDate': self.expiry_date.isoformat() if self.expiry_date else None,
            'location': self.location,
            'category': self.category,
            'description': self.description,
            'stockStatus': self.get_stock_status()
        }


class Invoice(db.Model):
    """Invoice/Payment model"""
    __tablename__ = 'invoices'
    
    id = db.Column(db.Integer, primary_key=True)
    invoice_id = db.Column(db.String(20), unique=True, nullable=False, index=True)
    patient_name = db.Column(db.String(100), nullable=False)
    date = db.Column(db.Date, default=datetime.utcnow)
    amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='Due')  # Paid, Due, Overdue
    items = db.Column(db.JSON)  # Store invoice items as JSON
    payment_method = db.Column(db.String(50))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.invoice_id,
            'patientName': self.patient_name,
            'date': self.date.isoformat() if self.date else None,
            'amount': self.amount,
            'status': self.status,
            'items': self.items or [],
            'paymentMethod': self.payment_method
        }


class AdmissionRecord(db.Model):
    """Track daily admission statistics"""
    __tablename__ = 'admission_records'
    
    id = db.Column(db.Integer, primary_key=True)
    date = db.Column(db.Date, nullable=False, unique=True)
    count = db.Column(db.Integer, default=0)
    
    def to_dict(self):
        return {
            'day': self.date.strftime('%a') if self.date else None,
            'date': self.date.isoformat() if self.date else None,
            'count': self.count
        }

"""Seed initial data into the database"""
from app import db
from app.models import Patient, Doctor, Medicine, User, AdmissionRecord
from datetime import datetime, timedelta
import random


def seed_database():
    """Seed the database with initial data if tables are empty"""

    seeded_anything = False

    # Seed Admin User (idempotent)
    if not User.query.filter_by(email='admin@ruralcare.org').first():
        admin = User(
            email='admin@ruralcare.org',
            name='Admin User',
            role='admin',
            phone='+919876543200',
            avatar_url='https://randomuser.me/api/portraits/men/1.jpg'
        )
        admin.set_password('admin123')
        db.session.add(admin)
        seeded_anything = True

    # Seed Citizen User (idempotent)
    if not User.query.filter_by(email='savitha.gowda@ruralcare.org').first():
        citizen = User(
            email='savitha.gowda@ruralcare.org',
            name='Savitha Gowda',
            role='citizen',
            phone='+919876543210',
            avatar_url='https://randomuser.me/api/portraits/women/60.jpg'
        )
        citizen.set_password('citizen123')
        db.session.add(citizen)
        seeded_anything = True

    # Seed Doctors
    if Doctor.query.count() == 0:
        doctors_data = [
        # Mangalore Doctors
        {'doctor_id': 'D001', 'name': 'Dr. Anjali Rao', 'specialty': 'Cardiology', 'status': 'Available', 'avatar_url': 'https://randomuser.me/api/portraits/women/1.jpg', 'location': 'Mangalore', 'phone': '+919876543210', 'experience_years': 12, 'consultation_fee': 800},
        {'doctor_id': 'D002', 'name': 'Dr. Prakash Kamath', 'specialty': 'Orthopedics', 'status': 'On Call', 'avatar_url': 'https://randomuser.me/api/portraits/men/2.jpg', 'location': 'Mangalore', 'phone': '+919876543211', 'experience_years': 15, 'consultation_fee': 900},
        {'doctor_id': 'D003', 'name': 'Dr. Vidya Shenoy', 'specialty': 'Pediatrics', 'status': 'Busy', 'avatar_url': 'https://randomuser.me/api/portraits/women/3.jpg', 'location': 'Mangalore', 'phone': '+919876543212', 'experience_years': 8, 'consultation_fee': 600},
        {'doctor_id': 'D004', 'name': 'Dr. Rajesh Alva', 'specialty': 'Neurology', 'status': 'Available', 'avatar_url': 'https://randomuser.me/api/portraits/men/4.jpg', 'location': 'Mangalore', 'phone': '+919876543213', 'experience_years': 20, 'consultation_fee': 1200},
        {'doctor_id': 'D005', 'name': 'Dr. Suma Shetty', 'specialty': 'Dermatology', 'status': 'Available', 'avatar_url': 'https://randomuser.me/api/portraits/women/5.jpg', 'location': 'Mangalore', 'phone': '+919876543214', 'experience_years': 10, 'consultation_fee': 700},
        {'doctor_id': 'D006', 'name': 'Dr. Ganesh Pai', 'specialty': 'Gastroenterology', 'status': 'Busy', 'avatar_url': 'https://randomuser.me/api/portraits/men/6.jpg', 'location': 'Mangalore', 'phone': '+919876543215', 'experience_years': 14, 'consultation_fee': 850},
        # Shivamogga Doctors
        {'doctor_id': 'D007', 'name': 'Dr. B. M. Suresh', 'specialty': 'Orthopedics', 'status': 'On Call', 'avatar_url': 'https://randomuser.me/api/portraits/men/7.jpg', 'location': 'Shivamogga', 'phone': '+919876543220', 'experience_years': 18, 'consultation_fee': 950},
        {'doctor_id': 'D008', 'name': 'Dr. Asha Kirana', 'specialty': 'Gynecology', 'status': 'Available', 'avatar_url': 'https://randomuser.me/api/portraits/women/8.jpg', 'location': 'Shivamogga', 'phone': '+919876543221', 'experience_years': 11, 'consultation_fee': 750},
        {'doctor_id': 'D009', 'name': 'Dr. Girish H', 'specialty': 'ENT', 'status': 'Busy', 'avatar_url': 'https://randomuser.me/api/portraits/men/9.jpg', 'location': 'Shivamogga', 'phone': '+919876543222', 'experience_years': 9, 'consultation_fee': 650},
        {'doctor_id': 'D010', 'name': 'Dr. Vinayaka K. S.', 'specialty': 'Pediatrics', 'status': 'Available', 'avatar_url': 'https://randomuser.me/api/portraits/women/10.jpg', 'location': 'Shivamogga', 'phone': '+919876543223', 'experience_years': 7, 'consultation_fee': 550},
        {'doctor_id': 'D011', 'name': 'Dr. M. G. Bhat', 'specialty': 'General Medicine', 'status': 'Available', 'avatar_url': 'https://randomuser.me/api/portraits/men/11.jpg', 'location': 'Shivamogga', 'phone': '+919876543224', 'experience_years': 25, 'consultation_fee': 500},
        {'doctor_id': 'D012', 'name': 'Dr. G. Kodandaram', 'specialty': 'Cardiology', 'status': 'Busy', 'avatar_url': 'https://randomuser.me/api/portraits/men/12.jpg', 'location': 'Shivamogga', 'phone': '+919876543225', 'experience_years': 16, 'consultation_fee': 1000},
    ]
    
        for d_data in doctors_data:
            doctor = Doctor(**d_data)
            db.session.add(doctor)
        seeded_anything = True

    # Seed Medicines
    if Medicine.query.count() == 0:
        medicines_data = [
        # Mangalore Inventory
        {'medicine_id': 'M001', 'name': 'Paracetamol 500mg', 'brand': 'Cipla', 'stock': 150, 'price': 1.50, 'expiry_date': datetime(2026, 12, 31), 'location': 'Mangalore', 'category': 'Pain Relief'},
        {'medicine_id': 'M002', 'name': 'Amoxicillin 250mg', 'brand': 'Sun Pharma', 'stock': 80, 'price': 10.00, 'expiry_date': datetime(2025, 11, 30), 'location': 'Mangalore', 'category': 'Antibiotic'},
        {'medicine_id': 'M003', 'name': 'Metformin 500mg', 'brand': 'Lupin', 'stock': 120, 'price': 5.25, 'expiry_date': datetime(2026, 8, 31), 'location': 'Mangalore', 'category': 'Diabetes'},
        {'medicine_id': 'M004', 'name': 'Atorvastatin 10mg', 'brand': "Dr. Reddy's", 'stock': 15, 'price': 8.00, 'expiry_date': datetime(2025, 9, 30), 'location': 'Mangalore', 'category': 'Cholesterol'},
        {'medicine_id': 'M005', 'name': 'Omeprazole 20mg', 'brand': 'Zydus Cadila', 'stock': 0, 'price': 7.50, 'expiry_date': datetime(2025, 1, 31), 'location': 'Mangalore', 'category': 'Gastric'},
        {'medicine_id': 'M006', 'name': 'Cetirizine 10mg', 'brand': 'Glenmark', 'stock': 200, 'price': 2.00, 'expiry_date': datetime(2027, 3, 31), 'location': 'Mangalore', 'category': 'Allergy'},
        # Shivamogga Inventory
        {'medicine_id': 'S001', 'name': 'Ibuprofen 400mg', 'brand': 'Mankind', 'stock': 130, 'price': 2.50, 'expiry_date': datetime(2026, 10, 31), 'location': 'Shivamogga', 'category': 'Pain Relief'},
        {'medicine_id': 'S002', 'name': 'Azithromycin 500mg', 'brand': 'Alkem', 'stock': 70, 'price': 15.00, 'expiry_date': datetime(2025, 12, 31), 'location': 'Shivamogga', 'category': 'Antibiotic'},
        {'medicine_id': 'S003', 'name': 'Glimiperide 1mg', 'brand': 'Torrent', 'stock': 90, 'price': 6.00, 'expiry_date': datetime(2026, 7, 31), 'location': 'Shivamogga', 'category': 'Diabetes'},
        {'medicine_id': 'S004', 'name': 'Rosuvastatin 20mg', 'brand': 'Intas', 'stock': 18, 'price': 12.50, 'expiry_date': datetime(2025, 8, 31), 'location': 'Shivamogga', 'category': 'Cholesterol'},
        {'medicine_id': 'S005', 'name': 'Pantoprazole 40mg', 'brand': 'Abbott', 'stock': 110, 'price': 8.75, 'expiry_date': datetime(2026, 2, 28), 'location': 'Shivamogga', 'category': 'Gastric'},
        {'medicine_id': 'S006', 'name': 'Loratadine 10mg', 'brand': "Divi's", 'stock': 0, 'price': 3.00, 'expiry_date': datetime(2025, 5, 31), 'location': 'Shivamogga', 'category': 'Allergy'},
    ]
    
        for m_data in medicines_data:
            medicine = Medicine(**m_data)
            db.session.add(medicine)
        seeded_anything = True

    # Seed Admission Records (last 30 days)
    if AdmissionRecord.query.count() == 0:
        for i in range(30):
            date = datetime.utcnow().date() - timedelta(days=29 - i)
            count = random.randint(10, 50)
            record = AdmissionRecord(date=date, count=count)
            db.session.add(record)
        seeded_anything = True

    if seeded_anything:
        db.session.commit()
        print("[SUCCESS] Database seeded successfully!")
        if Patient.query.count() == 0:
            print("[INFO] No sample patients were inserted. Add patients from the admin dashboard.")
    else:
        print("[INFO] Database already seeded. Nothing to do.")

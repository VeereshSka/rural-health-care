from flask import Blueprint, request, jsonify
from app import db
from app.models import Medicine
from datetime import datetime

bp = Blueprint('pharmacy', __name__, url_prefix='/api/pharmacy')

@bp.route('', methods=['GET'])
def get_medicines():
    """Get all medicines with optional filters"""
    search = request.args.get('search', '').lower()
    location = request.args.get('location')
    stock_status = request.args.get('stockStatus')
    category = request.args.get('category')
    
    query = Medicine.query
    
    if search:
        query = query.filter(
            db.or_(
                Medicine.name.ilike(f'%{search}%'),
                Medicine.brand.ilike(f'%{search}%')
            )
        )
    
    if location and location != 'All':
        query = query.filter(Medicine.location == location)
    
    if category and category != 'All':
        query = query.filter(Medicine.category == category)
    
    medicines = query.order_by(Medicine.name).all()
    
    # Filter by stock status after fetching (since it's calculated)
    if stock_status and stock_status != 'All':
        medicines = [m for m in medicines if m.get_stock_status() == stock_status]
    
    return jsonify([m.to_dict() for m in medicines])

@bp.route('/<string:medicine_id>', methods=['GET'])
def get_medicine(medicine_id):
    """Get a single medicine by ID"""
    medicine = Medicine.query.filter_by(medicine_id=medicine_id).first_or_404()
    return jsonify(medicine.to_dict())

@bp.route('', methods=['POST'])
def create_medicine():
    """Create a new medicine entry"""
    data = request.get_json()
    
    # Generate unique medicine ID
    location_prefix = 'M' if data.get('location') == 'Mangalore' else 'S'
    last_medicine = Medicine.query.filter(Medicine.medicine_id.like(f'{location_prefix}%')).order_by(Medicine.id.desc()).first()
    
    if last_medicine:
        new_num = int(last_medicine.medicine_id[1:]) + 1
    else:
        new_num = 1
    
    new_id = f"{location_prefix}{str(new_num).zfill(3)}"
    
    medicine = Medicine(
        medicine_id=new_id,
        name=data.get('name'),
        brand=data.get('brand'),
        stock=data.get('stock', 0),
        price=data.get('price', 0),
        expiry_date=datetime.strptime(data.get('expiryDate'), '%Y-%m-%d').date() if data.get('expiryDate') else None,
        location=data.get('location'),
        category=data.get('category'),
        description=data.get('description')
    )
    
    db.session.add(medicine)
    db.session.commit()
    
    return jsonify(medicine.to_dict()), 201

@bp.route('/<string:medicine_id>', methods=['PUT'])
def update_medicine(medicine_id):
    """Update a medicine"""
    medicine = Medicine.query.filter_by(medicine_id=medicine_id).first_or_404()
    data = request.get_json()
    
    for field in ['name', 'brand', 'stock', 'price', 'location', 'category', 'description']:
        if field in data:
            setattr(medicine, field, data[field])
    
    if 'expiryDate' in data:
        medicine.expiry_date = datetime.strptime(data['expiryDate'], '%Y-%m-%d').date()
    
    db.session.commit()
    
    return jsonify(medicine.to_dict())

@bp.route('/<string:medicine_id>', methods=['DELETE'])
def delete_medicine(medicine_id):
    """Delete a medicine"""
    medicine = Medicine.query.filter_by(medicine_id=medicine_id).first_or_404()
    db.session.delete(medicine)
    db.session.commit()
    
    return jsonify({'message': 'Medicine deleted successfully'})

@bp.route('/<string:medicine_id>/stock', methods=['PUT'])
def update_stock(medicine_id):
    """Update medicine stock"""
    medicine = Medicine.query.filter_by(medicine_id=medicine_id).first_or_404()
    data = request.get_json()
    
    action = data.get('action', 'set')  # set, add, subtract
    amount = data.get('amount', 0)
    
    if action == 'add':
        medicine.stock += amount
    elif action == 'subtract':
        medicine.stock = max(0, medicine.stock - amount)
    else:
        medicine.stock = amount
    
    db.session.commit()
    
    return jsonify(medicine.to_dict())

@bp.route('/categories', methods=['GET'])
def get_categories():
    """Get list of all unique categories"""
    categories = db.session.query(Medicine.category).distinct().filter(Medicine.category.isnot(None)).all()
    return jsonify(['All'] + [c[0] for c in categories])

@bp.route('/locations', methods=['GET'])
def get_locations():
    """Get list of all unique locations"""
    locations = db.session.query(Medicine.location).distinct().all()
    return jsonify(['All'] + [l[0] for l in locations])

@bp.route('/stats', methods=['GET'])
def get_stats():
    """Get pharmacy statistics"""
    total = Medicine.query.count()
    medicines = Medicine.query.all()
    
    in_stock = sum(1 for m in medicines if m.get_stock_status() == 'In Stock')
    low_stock = sum(1 for m in medicines if m.get_stock_status() == 'Low Stock')
    out_of_stock = sum(1 for m in medicines if m.get_stock_status() == 'Out of Stock')
    
    total_value = sum(m.stock * m.price for m in medicines)
    
    return jsonify({
        'total': total,
        'inStock': in_stock,
        'lowStock': low_stock,
        'outOfStock': out_of_stock,
        'totalValue': round(total_value, 2)
    })

@bp.route('/expiring', methods=['GET'])
def get_expiring():
    """Get medicines expiring soon (within 30 days)"""
    from datetime import timedelta
    threshold = datetime.utcnow().date() + timedelta(days=30)
    
    medicines = Medicine.query.filter(Medicine.expiry_date <= threshold).order_by(Medicine.expiry_date).all()
    return jsonify([m.to_dict() for m in medicines])

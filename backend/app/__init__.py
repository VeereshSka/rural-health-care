from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_migrate import Migrate
from config import Config

db = SQLAlchemy()
migrate = Migrate()

def create_app(config_class=Config):
    """Application factory function"""
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    
    # Register blueprints
    from app.routes import patients, doctors, appointments, pharmacy, auth, ai_services, dashboard
    app.register_blueprint(patients.bp)
    app.register_blueprint(doctors.bp)
    app.register_blueprint(appointments.bp)
    app.register_blueprint(pharmacy.bp)
    app.register_blueprint(auth.bp)
    app.register_blueprint(ai_services.bp)
    app.register_blueprint(dashboard.bp)
    
    # Create database tables
    with app.app_context():
        db.create_all()
        # Seed initial data if empty
        from app.seed_data import seed_database
        seed_database()
    
    @app.route('/api/health')
    def health_check():
        return {'status': 'healthy', 'message': 'Rural Health Care API is running!'}
    
    return app

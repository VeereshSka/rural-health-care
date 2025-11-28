"""
Rural Health Care Backend Server
Flask Application Entry Point
"""
from app import create_app

app = create_app()

if __name__ == '__main__':
    print("===========================================")
    print(" Rural Health Care Backend Server")
    print("===========================================")
    print(" API Documentation: http://localhost:5000/api/health")
    print("===========================================")
    app.run(debug=True, host='0.0.0.0', port=5000)

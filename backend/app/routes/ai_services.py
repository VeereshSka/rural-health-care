from flask import Blueprint, request, jsonify
from config import Config
import google.generativeai as genai

bp = Blueprint('ai_services', __name__, url_prefix='/api/ai')

# Configure Gemini
genai.configure(api_key=Config.GEMINI_API_KEY)

@bp.route('/diagnosis', methods=['POST'])
def get_diagnosis():
    """Get AI-powered diagnosis based on symptoms"""
    data = request.get_json()
    symptoms = data.get('symptoms', '')
    
    if not symptoms:
        return jsonify([])
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        prompt = f"""
        Based on the following patient symptoms, identify a list of possible medical conditions (diseases). 
        For each condition, provide its name and the relevant medical category/specialty.
        
        Patient Symptoms: "{symptoms}"
        
        Respond in JSON format as an array of objects with 'disease' and 'category' fields.
        Example: [{{"disease": "Common Cold", "category": "General Medicine"}}, {{"disease": "Flu", "category": "Infectious Disease"}}]
        
        Return ONLY the JSON array, no other text.
        """
        
        response = model.generate_content(prompt)
        result_text = response.text.strip()
        
        # Clean up response if needed
        if result_text.startswith('```json'):
            result_text = result_text[7:]
        if result_text.startswith('```'):
            result_text = result_text[3:]
        if result_text.endswith('```'):
            result_text = result_text[:-3]
        
        import json
        result = json.loads(result_text.strip())
        return jsonify(result)
        
    except Exception as e:
        print(f"Error in diagnosis: {e}")
        return jsonify({'error': str(e)}), 500

@bp.route('/prognosis', methods=['POST'])
def get_prognosis():
    """Get AI-powered prognosis prediction"""
    data = request.get_json()
    
    try:
        model = genai.GenerativeModel('gemini-1.5-pro')
        
        prompt = f"""
        As an expert medical AI, analyze the following patient data to determine the most likely final diagnosis.
        Provide a single, definitive condition, your confidence level in this diagnosis as a percentage, 
        and a detailed, professional recommendation for a solution or treatment plan.
        
        Patient Data:
        - Age: {data.get('age')}
        - Gender: {data.get('gender')}
        - Symptoms: "{data.get('symptoms')}"
        - Vitals:
          - Heart Rate: {data.get('vitals', {}).get('heartRate')} bpm
          - SpO2: {data.get('vitals', {}).get('spO2')}%
          - Temperature: {data.get('vitals', {}).get('temperature')}°C
        
        Respond in JSON format with these exact fields:
        {{"predictedCondition": "string", "confidenceScore": number, "recommendedSolution": "string"}}
        
        Return ONLY the JSON object, no other text.
        """
        
        response = model.generate_content(prompt)
        result_text = response.text.strip()
        
        # Clean up response
        if result_text.startswith('```json'):
            result_text = result_text[7:]
        if result_text.startswith('```'):
            result_text = result_text[3:]
        if result_text.endswith('```'):
            result_text = result_text[:-3]
        
        import json
        result = json.loads(result_text.strip())
        return jsonify(result)
        
    except Exception as e:
        print(f"Error in prognosis: {e}")
        return jsonify({'error': str(e)}), 500

@bp.route('/city-from-coords', methods=['POST'])
def get_city_from_coords():
    """Get city name from coordinates using AI"""
    data = request.get_json()
    latitude = data.get('latitude')
    longitude = data.get('longitude')
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        prompt = f"""
        Based on the latitude {latitude} and longitude {longitude}, identify if the location is within or 
        very near to a city from this list: ["Mangalore", "Shivamogga"]. If it is, return that city's name. 
        Otherwise, return the actual current city name. Respond with only the single city name.
        """
        
        response = model.generate_content(prompt)
        city = response.text.strip().replace('"', '').replace("'", '').replace('.', '')
        
        return jsonify({'city': city})
        
    except Exception as e:
        print(f"Error getting city: {e}")
        return jsonify({'city': 'Unknown Location'})

@bp.route('/address-from-coords', methods=['POST'])
def get_address_from_coords():
    """Get address from coordinates using AI"""
    data = request.get_json()
    latitude = data.get('latitude')
    longitude = data.get('longitude')
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        prompt = f"""
        Provide a formatted street address for the latitude {latitude} and longitude {longitude}. 
        Respond with only the address.
        """
        
        response = model.generate_content(prompt)
        return jsonify({'address': response.text.strip()})
        
    except Exception as e:
        print(f"Error getting address: {e}")
        return jsonify({'address': 'Address not found.'})

@bp.route('/nearby-facilities', methods=['POST'])
def find_nearby_facilities():
    """Find nearby medical facilities based on condition and location"""
    data = request.get_json()
    condition = data.get('condition', '')
    location = data.get('location', {})
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        prompt = f"""
        Based on the medical condition "{condition}" and location near latitude {location.get('latitude')} 
        and longitude {location.get('longitude')}, suggest 5 nearby hospitals or clinics that could treat this condition.
        
        For each facility, provide a realistic name and a Google Maps search URL.
        
        Respond in JSON format as an array:
        [{{"title": "Hospital Name", "uri": "https://www.google.com/maps/search/Hospital+Name"}}]
        
        Return ONLY the JSON array.
        """
        
        response = model.generate_content(prompt)
        result_text = response.text.strip()
        
        if result_text.startswith('```json'):
            result_text = result_text[7:]
        if result_text.startswith('```'):
            result_text = result_text[3:]
        if result_text.endswith('```'):
            result_text = result_text[:-3]
        
        import json
        result = json.loads(result_text.strip())
        return jsonify(result)
        
    except Exception as e:
        print(f"Error finding facilities: {e}")
        return jsonify([])


import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { MedicalFacility, DiagnosisResult, PrognosisResult, AdmissionDataPoint } from "../types";

// Use GEMINI_API_KEY from environment (Vite exposes it via import.meta.env)
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY || process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const getDiagnosis = async (symptoms: string): Promise<DiagnosisResult[]> => {
  if (!symptoms) {
    return [];
  }

  const prompt = `
    Based on the following patient symptoms, identify a list of possible medical conditions (diseases). 
    For each condition, provide its name and the relevant medical category/specialty.

    Patient Symptoms: "${symptoms}"
  `;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        disease: {
                            type: Type.STRING,
                            description: 'The name of the possible disease or condition.',
                        },
                        category: {
                            type: Type.STRING,
                            description: 'The medical category or specialty that this disease falls under (e.g., Cardiology, Neurology, Infectious Disease).',
                        },
                    },
                    required: ["disease", "category"],
                },
            },
        }
    });

    const jsonString = response.text.trim();
    if (!jsonString) {
        return [];
    }
    const result: DiagnosisResult[] = JSON.parse(jsonString);
    return result;

  } catch (error) {
    console.error("Error generating diagnosis from Gemini:", error);
    throw new Error("Failed to communicate with the AI model.");
  }
};

export const findNearbyFacilities = async (
  condition: string,
  location: { latitude: number; longitude: number }
): Promise<MedicalFacility[]> => {
  const prompt = `Based on the following medical analysis, list nearby rural clinics, Primary Health Centers (PHCs), or specialists that are well-suited to handle these conditions.
  Analysis: "${condition}"`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{googleMaps: {}}],
        toolConfig: {
            retrievalConfig: {
                latLng: {
                    latitude: location.latitude,
                    longitude: location.longitude,
                }
            }
        }
      },
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const facilities: MedicalFacility[] = groundingChunks
      .map((chunk: any) => {
        if (chunk.maps?.title && chunk.maps?.uri) {
          return {
            title: chunk.maps.title,
            uri: chunk.maps.uri,
          };
        }
        return null;
      })
      .filter((h: MedicalFacility | null): h is MedicalFacility => h !== null);
    
    return facilities;
  } catch (error) {
    console.error('Error finding nearby facilities:', error);
    throw new Error('Failed to communicate with the AI model for facility search.');
  }
};

interface PrognosisInput {
  symptoms: string;
  vitals: {
    heartRate: number;
    spO2: number;
    temperature: number;
  };
  age: number;
  gender: 'Male' | 'Female' | 'Other';
}

export const getPrognosis = async (data: PrognosisInput): Promise<PrognosisResult> => {
      const prompt = `
        As an expert medical AI, analyze the following patient data to determine the most likely final diagnosis. 
        Provide a single, definitive condition, your confidence level in this diagnosis as a percentage, and a detailed, professional recommendation for a solution or treatment plan.

        Patient Data:
        - Age: ${data.age}
        - Gender: ${data.gender}
        - Symptoms: "${data.symptoms}"
        - Vitals:
          - Heart Rate: ${data.vitals.heartRate} bpm
          - SpO2: ${data.vitals.spO2}%
          - Temperature: ${data.vitals.temperature}°C

        Your response must be a single JSON object.
      `;

      // Check if API key is configured
      if (!apiKey || apiKey.length < 30) {
        console.warn('Gemini API key not configured or invalid, using mock response');
        // Return a helpful mock response for demo purposes
        return generateMockPrognosis(data);
      }

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash', // Using flash model for reliability
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                predictedCondition: { type: Type.STRING, description: "The single most likely final diagnosis." },
                confidenceScore: { type: Type.NUMBER, description: "Confidence level for the diagnosis, from 0 to 100." },
                recommendedSolution: { type: Type.STRING, description: "A detailed treatment plan, including tests, medications, or lifestyle changes." }
              },
              required: ["predictedCondition", "confidenceScore", "recommendedSolution"]
            }
          }
        });
        
        const jsonString = response.text.trim();
        const result: PrognosisResult = JSON.parse(jsonString);
        return result;
      } catch (error) {
        console.error("Error generating prognosis from Gemini:", error);
        // Fallback to mock response if API fails
        console.warn('Falling back to mock prognosis response');
        return generateMockPrognosis(data);
      }
    };

// Mock prognosis generator for demo/offline mode
const generateMockPrognosis = (data: PrognosisInput): PrognosisResult => {
  const symptoms = data.symptoms.toLowerCase();
  
  // Analyze symptoms for common patterns
  if (symptoms.includes('chest pain') || symptoms.includes('heart')) {
    const isHighRisk = data.vitals.heartRate > 100 || data.age > 50;
    return {
      predictedCondition: isHighRisk ? 'Acute Coronary Syndrome (Possible)' : 'Musculoskeletal Chest Pain',
      confidenceScore: isHighRisk ? 75 : 68,
      recommendedSolution: isHighRisk 
        ? `URGENT: Given the chest pain with ${data.vitals.heartRate > 100 ? 'elevated heart rate' : 'patient age'}, immediate cardiac evaluation is recommended.\n\n1. Perform 12-lead ECG immediately\n2. Check cardiac biomarkers (Troponin I/T)\n3. Administer aspirin 325mg if not contraindicated\n4. Continuous cardiac monitoring\n5. Refer to cardiologist for further evaluation\n6. Consider stress test or coronary angiography based on initial findings`
        : `Based on the presentation, this appears to be musculoskeletal in origin.\n\n1. Physical examination of chest wall\n2. NSAIDs for pain relief (Ibuprofen 400mg TID)\n3. Apply warm compress to affected area\n4. Rest and avoid strenuous activities\n5. Follow up in 1 week if symptoms persist\n6. Return immediately if pain worsens or new symptoms develop`
    };
  }
  
  if (symptoms.includes('fever') || data.vitals.temperature > 38) {
    return {
      predictedCondition: 'Viral Upper Respiratory Infection',
      confidenceScore: 72,
      recommendedSolution: `Based on fever and symptoms, likely viral infection.\n\n1. Symptomatic treatment with antipyretics (Paracetamol 500mg every 6 hours)\n2. Ensure adequate hydration (2-3 liters daily)\n3. Rest for 3-5 days\n4. Monitor SpO2 levels (currently ${data.vitals.spO2}%)\n5. If fever persists >5 days or SpO2 drops below 94%, seek immediate medical attention\n6. Consider COVID-19/Influenza testing if indicated`
    };
  }
  
  if (symptoms.includes('headache') || symptoms.includes('head pain')) {
    return {
      predictedCondition: 'Tension-Type Headache',
      confidenceScore: 70,
      recommendedSolution: `Presentation suggests tension-type headache.\n\n1. Analgesics: Paracetamol 1g or Ibuprofen 400mg\n2. Stress management and relaxation techniques\n3. Adequate sleep (7-8 hours)\n4. Reduce screen time\n5. Consider massage therapy for neck muscles\n6. If headaches are frequent (>15 days/month), prophylactic treatment may be needed`
    };
  }
  
  if (symptoms.includes('cough') || symptoms.includes('cold') || symptoms.includes('throat')) {
    return {
      predictedCondition: 'Acute Pharyngitis / Common Cold',
      confidenceScore: 74,
      recommendedSolution: `Viral upper respiratory infection likely.\n\n1. Supportive care with rest and hydration\n2. Warm saline gargles 3-4 times daily\n3. Lozenges for throat relief\n4. Antihistamines if nasal congestion present\n5. Honey with warm water for cough relief\n6. Monitor for secondary bacterial infection (worsening symptoms after 5-7 days)`
    };
  }
  
  if (symptoms.includes('stomach') || symptoms.includes('abdominal') || symptoms.includes('nausea')) {
    return {
      predictedCondition: 'Acute Gastroenteritis',
      confidenceScore: 71,
      recommendedSolution: `GI symptoms suggest gastroenteritis.\n\n1. Oral rehydration solution (ORS) - frequent small sips\n2. BRAT diet (Banana, Rice, Applesauce, Toast)\n3. Antiemetics if needed (Ondansetron 4mg)\n4. Avoid dairy and fatty foods for 48 hours\n5. Probiotics to restore gut flora\n6. Seek care if blood in stool, severe dehydration, or fever >39°C`
    };
  }
  
  // Default response for unrecognized symptoms
  return {
    predictedCondition: 'Non-Specific Symptom Complex - Further Evaluation Needed',
    confidenceScore: 55,
    recommendedSolution: `Based on the provided symptoms, a definitive diagnosis requires further evaluation.\n\n1. Complete blood count (CBC) and basic metabolic panel\n2. Detailed physical examination\n3. Review of patient's medical history and current medications\n4. Consider imaging studies if indicated\n5. Monitor vitals: HR ${data.vitals.heartRate}bpm, SpO2 ${data.vitals.spO2}%, Temp ${data.vitals.temperature}°C\n6. Schedule follow-up appointment in 3-5 days\n\nNote: This is an AI-assisted preliminary assessment. Clinical correlation is essential.`
  };
};

export const getCityFromCoordinates = async (coords: { latitude: number; longitude: number }): Promise<string> => {
  // Use OpenStreetMap Nominatim for FREE and ACCURATE reverse geocoding
  // This replaces the unreliable Gemini-based approach
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}&zoom=10`,
      {
        headers: {
          'User-Agent': 'RuralHealthCare/1.0'
        }
      }
    );
    
    if (!response.ok) throw new Error('Geocoding failed');
    
    const data = await response.json();
    
    // Extract city from the response
    let city = data.address?.city || 
               data.address?.town || 
               data.address?.village ||
               data.address?.county ||
               data.address?.state_district ||
               'Unknown Location';
    
    // Normalize Karnataka city names
    const normalizedCity = city.toLowerCase();
    if (normalizedCity.includes('mangal') || normalizedCity.includes('mangaluru')) {
      return 'Mangalore';
    }
    if (normalizedCity.includes('shivamogga') || normalizedCity.includes('shimoga')) {
      return 'Shivamogga';
    }
    if (normalizedCity.includes('bangalore') || normalizedCity.includes('bengaluru')) {
      return 'Bangalore';
    }
    if (normalizedCity.includes('mysore') || normalizedCity.includes('mysuru')) {
      return 'Mysore';
    }
    
    return city;
  } catch (error) {
    console.error("Error getting city from coordinates:", error);
    return "Unknown Location";
  }
};

export const getAddressFromCoordinates = async (coords: { latitude: number; longitude: number }): Promise<string> => {
  const prompt = `Provide a formatted street address for the latitude ${coords.latitude} and longitude ${coords.longitude}. Respond with only the address.`;
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Error getting address from coordinates:", error);
    return "Address not found.";
  }
};

export const getMapImageFromCoordinates = async (coords: { latitude: number; longitude: number }): Promise<string> => {
  const prompt = `Generate a simple, abstract map centered on latitude ${coords.latitude} and longitude ${coords.longitude}. Place a prominent red pin at this exact location. The style should be clean, minimalist, and visually appealing, suitable for a dashboard UI. Avoid any text or labels on the map.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:image/png;base64,${base64ImageBytes}`;
      }
    }
    throw new Error("No image data found in response.");

  } catch (error) {
    console.error("Error generating map image:", error);
    throw new Error("Failed to generate map image.");
  }
};

export const getAdmissionTrends = async (period: 'Weekly' | 'Monthly'): Promise<AdmissionDataPoint[]> => {
    // Simulate backend logic using Gemini to generate realistic trend data for specific timeframes
    const isMonthly = period === 'Monthly';
    const count = isMonthly ? 30 : 7;
    const prompt = `
      Generate a realistic JSON array of ${count} objects representing patient admission counts for the last ${period.toLowerCase()}.
      Each object must have:
      - "day" (string). ${isMonthly ? 'Use format "D1", "D2", etc. for days of the month.' : 'Use format "Mon", "Tue", etc. for days of the week.'}
      - "count" (integer between 5 and 60, with some variance).
      
      The data should mimic a realistic medical clinic scenario.
      Respond ONLY with the JSON array.
    `;

    try {
        const response = await ai.models.generateContent({
             model: 'gemini-2.5-flash',
             contents: prompt,
             config: { 
                 responseMimeType: "application/json",
                 responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            day: { type: Type.STRING },
                            count: { type: Type.INTEGER }
                        },
                        required: ["day", "count"]
                    }
                 }
            }
        });
        const result: AdmissionDataPoint[] = JSON.parse(response.text.trim());
        return result;
    } catch (e) {
        console.error("Error fetching admission trends:", e);
        // Fallback data if simulation fails
        return Array.from({ length: count }, (_, i) => ({ 
            day: isMonthly ? `D${i+1}` : ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i], 
            count: 10 + Math.floor(Math.random() * 30) 
        }));
    }
}

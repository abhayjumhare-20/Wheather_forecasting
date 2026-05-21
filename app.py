from flask import Flask, request, jsonify, send_file, send_from_directory
import joblib
import numpy as np
import os

app = Flask(__name__)

# Load the model and encoder
model = joblib.load('rain_model.pkl')
encoder = joblib.load('wind_dir_encoder.pkl')

@app.route('/')
def index():
    return send_file('weather_static.html')

@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory('.', filename)

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        # Extract features
        features = [
            data['MinTemp'],
            data['MaxTemp'],
            data['WindGustDir'],  # Assume it's a string like 'NW'
            data['WindGustSpeed'],
            data['Humidity'],
            data['Pressure'],
            data['Temp']
        ]
        # Encode WindGustDir
        features[2] = encoder.transform([str(features[2])])[0]
        # Predict
        prediction = model.predict([features])[0]
        return jsonify({'RainTomorrow': prediction})
    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True)

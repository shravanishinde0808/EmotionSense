# app.py
import base64
import binascii
from pathlib import Path

import cv2
import numpy as np
from flask import Flask, jsonify, render_template, request
from keras.models import load_model

app = Flask(__name__)

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / 'model' / 'emotion_model.h5'

model = load_model(MODEL_PATH)

# Map of class indices to emotions
emotion_labels = ['Angry', 'Disgust', 'Fear', 'Happy', 'Sad', 'Surprise', 'Neutral']

def predict_emotion(image_data):
    # Convert a data URL or raw base64 image to an OpenCV image
    encoded = image_data.split(',', 1)[-1]
    img_data = base64.b64decode(encoded)
    np_img = np.frombuffer(img_data, np.uint8)
    img = cv2.imdecode(np_img, cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise ValueError('The uploaded image could not be decoded')

    img = cv2.resize(img, (48, 48))
    img = img.reshape(1, 48, 48, 1) / 255.0

    predictions = model.predict(img, verbose=0)
    emotion = emotion_labels[np.argmax(predictions)]

    # Informational rule only; this is not a clinical depression assessment
    if emotion in ['Sad', 'Neutral', 'Fear']:
        depression = "Possibly Depressed"
    else:
        depression = "Low Risk"

    return emotion, depression

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/analyze', methods=['POST'])
def analyze():
    data = request.get_json(silent=True)
    if not data or not isinstance(data.get('image'), str):
        return jsonify({'error': 'A base64 image is required'}), 400

    try:
        emotion, depression = predict_emotion(data['image'])
    except (ValueError, binascii.Error) as exc:
        return jsonify({'error': str(exc)}), 400
    except Exception as exc:
        app.logger.exception('Emotion prediction failed')
        return jsonify({'error': 'Emotion prediction failed'}), 500

    return jsonify({'emotion': emotion, 'depression': depression})

if __name__ == '__main__':
    app.run(debug=False)

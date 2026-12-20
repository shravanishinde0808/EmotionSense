import base64
import binascii
import os
import re
from pathlib import Path

import cv2
import numpy as np
from flask import Flask, jsonify, render_template, request
from keras.models import load_model
from werkzeug.exceptions import BadRequest, RequestEntityTooLarge, UnsupportedMediaType

from emotion_config import EMOTION_LABELS

app = Flask(__name__)

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / 'model' / 'emotion_model.h5'
FACE_CASCADE_PATH = (
    Path(cv2.data.haarcascades) / 'haarcascade_frontalface_default.xml'
)

MAX_REQUEST_BYTES = 5 * 1024 * 1024
MAX_IMAGE_DIMENSION = 4096
MAX_IMAGE_PIXELS = 16_000_000
MAX_FACES = int(os.environ.get('EMOTIONSENSE_MAX_FACES', '10'))
CONFIDENCE_THRESHOLD = float(
    os.environ.get('EMOTIONSENSE_CONFIDENCE_THRESHOLD', '0.50')
)

if MAX_FACES < 1:
    raise ValueError('EMOTIONSENSE_MAX_FACES must be at least 1')
if not 0.0 <= CONFIDENCE_THRESHOLD <= 1.0:
    raise ValueError('EMOTIONSENSE_CONFIDENCE_THRESHOLD must be between 0 and 1')

app.config['MAX_CONTENT_LENGTH'] = MAX_REQUEST_BYTES

model = load_model(MODEL_PATH)
face_detector = cv2.CascadeClassifier(str(FACE_CASCADE_PATH))
if face_detector.empty():
    raise RuntimeError(f'Could not load face detector: {FACE_CASCADE_PATH}')

_DATA_URL_PATTERN = re.compile(r'^data:image/[^;,]+;base64,(.*)$', re.DOTALL)


def _error_response(code, message, status_code):
    return jsonify({
        'status': 'error',
        'error': {'code': code, 'message': message},
    }), status_code


def _decode_image(image_data):
    match = _DATA_URL_PATTERN.fullmatch(image_data)
    encoded = match.group(1) if match else image_data
    try:
        image_bytes = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError('The image must contain valid Base64 data') from exc

    image = cv2.imdecode(np.frombuffer(image_bytes, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError('The uploaded data is not a supported image')

    height, width = image.shape[:2]
    if (
        width > MAX_IMAGE_DIMENSION
        or height > MAX_IMAGE_DIMENSION
        or width * height > MAX_IMAGE_PIXELS
    ):
        raise OverflowError('The image dimensions exceed the allowed limit')
    return image


def _valid_face_crop(image, box):
    image_height, image_width = image.shape[:2]
    try:
        x, y, width, height = (int(value) for value in box)
    except (TypeError, ValueError, OverflowError):
        return None

    if x < 0 or y < 0 or width <= 0 or height <= 0:
        return None
    right = min(x + width, image_width)
    bottom = min(y + height, image_height)
    if x >= image_width or y >= image_height or right <= x or bottom <= y:
        return None

    return (x, y, right - x, bottom - y), image[y:bottom, x:right]


def _prediction_scores(predictions, expected_faces):
    scores = np.asarray(predictions)
    expected_shape = (expected_faces, len(EMOTION_LABELS))
    if scores.shape != expected_shape:
        raise RuntimeError(
            f'Model returned shape {scores.shape}; expected {expected_shape}'
        )
    if not np.isfinite(scores).all() or (scores < 0).any() or (scores > 1).any():
        raise RuntimeError('Model returned invalid probability scores')
    if not np.allclose(scores.sum(axis=1), 1.0, rtol=1e-3, atol=1e-3):
        raise RuntimeError('Model scores do not form valid softmax distributions')
    return scores


def analyze_image(image_data):
    image = _decode_image(image_data)
    height, width = image.shape[:2]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    shortest_side = min(width, height)
    detection_scale = (
        min(4, max(1, (96 + shortest_side - 1) // shortest_side))
        if max(width, height) <= 160
        else 1
    )
    detection_image = (
        cv2.resize(
            gray,
            None,
            fx=detection_scale,
            fy=detection_scale,
            interpolation=cv2.INTER_CUBIC,
        )
        if detection_scale > 1
        else gray
    )
    detections = face_detector.detectMultiScale(
        detection_image,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(30, 30),
    )

    faces = []
    crops = []
    for box in detections:
        if len(faces) >= MAX_FACES:
            break
        if detection_scale > 1:
            x, y, box_width, box_height = (int(value) for value in box)
            left = x // detection_scale
            top = y // detection_scale
            right = (x + box_width + detection_scale - 1) // detection_scale
            bottom = (y + box_height + detection_scale - 1) // detection_scale
            box = (left, top, right - left, bottom - top)
        validated = _valid_face_crop(image, box)
        if validated is None:
            continue
        coordinates, crop = validated
        crop_gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
        resized = cv2.resize(crop_gray, (48, 48))
        crops.append(resized.astype(np.float32) / 255.0)
        faces.append(coordinates)

    image_metadata = {'width': width, 'height': height}
    if not crops:
        return {
            'status': 'no_face_detected',
            'image': image_metadata,
            'face_count': 0,
            'faces': [],
            'confidence_threshold': CONFIDENCE_THRESHOLD,
            'confidence_threshold_is_heuristic': True,
            'confidence_is_model_probability_not_accuracy': True,
        }

    model_input = np.asarray(crops, dtype=np.float32).reshape(-1, 48, 48, 1)
    predictions = model.predict(model_input, verbose=0)
    scores = _prediction_scores(predictions, len(crops))

    results = []
    for coordinates, distribution in zip(faces, scores):
        best_index = int(np.argmax(distribution))
        x, y, face_width, face_height = coordinates
        results.append({
            'bounding_box': {
                'x': x,
                'y': y,
                'width': face_width,
                'height': face_height,
            },
            'emotion': EMOTION_LABELS[best_index],
            'confidence': float(distribution[best_index]),
            'low_confidence': bool(
                distribution[best_index] < CONFIDENCE_THRESHOLD
            ),
            'scores': {
                label: float(score)
                for label, score in zip(EMOTION_LABELS, distribution)
            },
        })

    return {
        'status': 'ok',
        'image': image_metadata,
        'face_count': len(results),
        'faces': results,
        'confidence_threshold': CONFIDENCE_THRESHOLD,
        'confidence_threshold_is_heuristic': True,
        'confidence_is_model_probability_not_accuracy': True,
    }


@app.errorhandler(RequestEntityTooLarge)
def handle_oversized_request(error):
    return _error_response(
        'request_too_large',
        'The request exceeds the maximum allowed size.',
        error.code or 413,
    )


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/analyze', methods=['POST'])
def analyze():
    try:
        data = request.get_json()
    except (BadRequest, UnsupportedMediaType):
        return _error_response(
            'invalid_json',
            'Request body must be valid JSON with an application/json content type.',
            400,
        )

    if not isinstance(data, dict):
        return _error_response(
            'invalid_json',
            'Request body must be a JSON object.',
            400,
        )
    if not isinstance(data.get('image'), str) or not data['image'].strip():
        return _error_response(
            'missing_image',
            'A non-empty Base64 image is required in the image field.',
            400,
        )

    try:
        result = analyze_image(data['image'])
    except OverflowError as exc:
        return _error_response('image_too_large', str(exc), 413)
    except ValueError as exc:
        return _error_response('invalid_image', str(exc), 400)
    except Exception:
        app.logger.exception('Image analysis failed')
        return _error_response(
            'analysis_failed',
            'The image could not be analyzed.',
            500,
        )

    return jsonify(result)


if __name__ == '__main__':
    app.run(debug=False)

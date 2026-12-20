# EmotionSense

![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![Flask 3.x](https://img.shields.io/badge/Flask-3.x-000000?logo=flask&logoColor=white)
![TensorFlow 2.x](https://img.shields.io/badge/TensorFlow-2.x-FF6F00?logo=tensorflow&logoColor=white)
![OpenCV 4.x](https://img.shields.io/badge/OpenCV-4.x-5C3EE8?logo=opencv&logoColor=white)

EmotionSense is a local web application for classifying visible facial-expression patterns in still images and webcam frames. It combines a Flask API, OpenCV Haar Cascade face detection, and a seven-class TensorFlow/Keras convolutional neural network (CNN), with an optional rule-based wellness activity module.

> **Scope:** EmotionSense labels visual expression patterns. It does not determine a person's internal emotional state, diagnose depression, or provide a mental-health assessment.

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Application Workflow](#application-workflow)
- [CNN Model Architecture](#cnn-model-architecture)
- [Dataset Details](#dataset-details)
- [Model Training and Evaluation](#model-training-and-evaluation)
- [Emotion Classes](#emotion-classes)
- [Wellness Recommendation Module](#wellness-recommendation-module)
- [API Documentation](#api-documentation)
- [Project Directory Structure](#project-directory-structure)
- [Prerequisites and Installation](#prerequisites-and-installation)
- [Model and Dataset Setup](#model-and-dataset-setup)
- [Running the Application](#running-the-application)
- [How to Use](#how-to-use)
- [Input Validation and Security](#input-validation-and-security)
- [Testing and Verification](#testing-and-verification)
- [Known Limitations](#known-limitations)
- [Privacy and Responsible Use](#privacy-and-responsible-use)
- [Troubleshooting](#troubleshooting)

## Project Overview

Facial-expression classification is a computer-vision task: a model maps image pixels to a set of expression labels. EmotionSense provides a small end-to-end example of that workflow, from browser-based image acquisition through face detection and CNN inference to displayed per-face results.

Project objectives:

- Demonstrate a Python/Flask inference service connected to a browser interface.
- Detect faces in a submitted image or captured webcam frame and classify each detected face into one of seven expression classes.
- Show model scores and optional general wellness activities without presenting the output as a diagnosis.

The project is an educational portfolio application, not a validated production, clinical, identity, or mental-health system. The model and dataset files in the development workspace are not included in Git.

## Key Features

- Browse for, drag and drop, preview, and explicitly analyze a JPG or PNG image.
- Start webcam access and separately start continuous frame analysis; pause, resume, and stop the session.
- Detect multiple faces, show a bounding box for each, and select an individual face's result.
- Classify faces into seven expression classes.
- Display the predicted class, its model probability, a heuristic low-confidence flag, and the full seven-class score distribution.
- Show deterministic, rule-based wellness recommendations; low-confidence predictions use general recommendations.
- Open optional YouTube **search results** for selected activity tutorials. The application does not fetch or analyze YouTube videos.
- Return a structured no-face result and JSON errors for malformed requests and invalid or oversized images.
- Process up to **10 faces per image by default**. The positive integer limit can be changed with `EMOTIONSENSE_MAX_FACES`.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | HTML, CSS, browser JavaScript, `getUserMedia`, Canvas, Fetch API |
| Backend | Python 3.11, Flask, Werkzeug |
| Machine learning | TensorFlow with Keras, NumPy |
| Computer vision | OpenCV, bundled Haar Cascade frontal-face classifier |
| Training data input | Keras `ImageDataGenerator` directory loaders |

Python dependency ranges are listed in [`requirements.txt`](requirements.txt). TensorFlow provides the `keras` package imported by the Python scripts; Flask depends on Werkzeug.

## System Architecture

```mermaid
flowchart LR
    U[User]
    subgraph Browser["Browser UI"]
        I[Image selection and preview]
        C[Webcam capture]
        P[Resize and Base64 encode]
        R[Results, face selector and overlays]
        W[Rule-based wellness module]
    end
    subgraph Server["Flask application"]
        API["GET / and POST /analyze"]
        V[Request and image validation]
        D[OpenCV image decode]
        H[Haar Cascade face detection]
        F[Crop each face, grayscale, resize 48x48, normalize]
        M["TensorFlow/Keras CNN"]
        J[Per-face JSON results]
    end
    Y[YouTube search results]

    U --> I
    U --> C
    I --> P
    C --> P
    P -->|JSON Base64 request| API
    API --> V --> D --> H
    H -->|up to 10 face crops| F
    F --> M --> J
    H -->|no faces| J
    J -->|JSON response| R
    R --> W
    W -->|user-initiated external link| Y
```

The webcam is accessed in the browser. Image frames are sent to Flask for server-side inference; the CNN is not run in the browser.

## Application Workflow

### Still image

1. The user selects or drops a JPG or PNG. The browser validates the file, creates a local preview, and waits for the explicit **Analyze Image** action.
2. Before upload, the browser prepares a copy if needed to fit the server's request and dimension limits.
3. The browser sends the prepared image as Base64 JSON to `POST /analyze`.
4. Flask decodes and validates the image. OpenCV converts it to grayscale and detects faces with its bundled frontal-face Haar Cascade.
5. Up to 10 detected faces are cropped, resized to 48×48 grayscale pixels, scaled to `[0, 1]`, and passed to the CNN.
6. Flask returns per-face boxes, labels, probabilities, and class scores. The browser renders the result and lets the user select a face.

### Webcam

1. The user selects **Start Camera**. The browser requests video-only camera permission, targeting an ideal 640×480 frame size.
2. The user separately selects **Start Analysis**. The browser captures a frame, prepares it, and sends it to the same `/analyze` endpoint.
3. Analysis repeats asynchronously, with a target interval of about 850 ms between frame starts when processing is faster. This is not native-frame-rate inference.
4. The user can pause, resume, or stop. Stopping releases the camera tracks; repeated analysis errors pause the loop.

## CNN Model Architecture

The existing model expects a `48×48×1` grayscale input and returns seven softmax scores. The architecture and parameter total below were inspected on the local HDF5 model artifact.

| Layer | Output shape | Configuration | Parameters |
|---|---:|---|---:|
| Input | `48×48×1` | Grayscale image | 0 |
| Conv2D | `46×46×32` | 32 filters, 3×3, ReLU | 320 |
| MaxPooling2D | `23×23×32` | 2×2 pool | 0 |
| Conv2D | `21×21×64` | 64 filters, 3×3, ReLU | 18,496 |
| MaxPooling2D | `10×10×64` | 2×2 pool | 0 |
| Flatten | `6400` | — | 0 |
| Dense | `128` | ReLU | 819,328 |
| Dropout | `128` | Rate `0.5` | 0 |
| Dense | `7` | Softmax | 903 |
| **Total** |  |  | **839,047** |

The training script compiles this network with the Adam optimizer, categorical cross-entropy loss, and accuracy metric. The class order used by the current training, evaluation, and inference code is listed in [Emotion Classes](#emotion-classes).

## Dataset Details

These counts describe the dataset currently present in the development workspace. The dataset itself is excluded from Git and is not distributed with this project.

| Class folder | Training images | Validation images (`test/`) |
|---|---:|---:|
| `angry` | 3,995 | 958 |
| `disgust` | 436 | 111 |
| `fear` | 4,097 | 1,024 |
| `happy` | 7,215 | 1,774 |
| `neutral` | 4,965 | 1,233 |
| `sad` | 4,830 | 1,247 |
| `surprise` | 3,171 | 831 |
| **Total** | **28,709** | **7,178** |

The training and validation directory loaders use grayscale images, target size 48×48, nearest-neighbor resizing, and `1/255` rescaling. The current directory loaders were executed and reported the counts and class indices shown above.

**Dataset availability is not model provenance.** The existing model has no saved class-index mapping, training history, or dataset identity. The available files do not establish that this specific model was trained on the local 28,709-image directory. The `test/` directory is used as validation by the training script, so it is not an independent holdout set.

## Model Training and Evaluation

### Training

[`train_model.py`](train_model.py) validates that both split directories contain the seven class folders, creates grayscale 48×48 generators, and explicitly fixes their class order. It trains for 20 epochs with batches of 64 and saves the best checkpoint by `val_accuracy`.

The default output is `model/emotion_model_candidate.h5`, with a companion `.metadata.json` file containing the configured class mapping, preprocessing, hyperparameters, and training history. The script refuses to write directly to `model/emotion_model.h5` unless `--replace-existing-model` is supplied.

```bash
python train_model.py
```

Training requires a separately obtained, appropriately licensed dataset in the expected directory structure. It was not run as part of this README update.

### Evaluation

[`evaluate_model.py`](evaluate_model.py) loads the existing model without retraining and checks its input/output shapes. Quick mode samples up to 50 images per class with a fixed seed; full mode evaluates all images in the validation directory. It reports sample metrics, a confusion matrix, confidence-threshold breakdown, and a limited Haar Cascade proxy check.

```bash
python evaluate_model.py --mode quick --seed 42 --per-class 50
python evaluate_model.py --mode full
```

A recorded quick run evaluated 350 selected validation images (50 per class) and reported **43.71% sample accuracy**. Per-class recall on that sample was Angry 32%, Disgust 20%, Fear 32%, Happy 74%, Neutral 44%, Sad 46%, and Surprise 58%. These are results for that selected sample and the current code mapping—not a general accuracy claim, independent test result, or guarantee of real-world webcam/image performance. The model's provenance and historical class mapping are unverified. The evaluation script's face-detection proxy uses tiny prepared validation images and does not substitute for testing the full-resolution application pipeline.

## Emotion Classes

The current model-index order is shared by `emotion_config.py`, the training and validation generators, the evaluation script, and Flask inference:

| Model index | Directory | Display label |
|---:|---|---|
| 0 | `angry` | Angry |
| 1 | `disgust` | Disgust |
| 2 | `fear` | Fear |
| 3 | `happy` | Happy |
| 4 | `neutral` | Neutral |
| 5 | `sad` | Sad |
| 6 | `surprise` | Surprise |

The local HDF5 artifact does not store semantic class names or a class-index mapping. The table documents the current code configuration, not independently verified historical training metadata for that artifact.

## Wellness Recommendation Module

[`static/wellness.js`](static/wellness.js) maps expression labels to predefined activity lists. It is rule-based and is not another trained model. Activities include breathing, grounding, mindfulness, stretching, everyday self-care, and optional journaling.

The selected face's current prediction drives image-based recommendations. Low-confidence results show general activities; no-face or cleared results remove expression-based recommendations. Webcam recommendations use the selected face and apply a short stability delay to reduce rapid changes. Journal text and activity state remain in the browser and are not sent to Flask or saved by the application.

Some activities provide links that open YouTube **search results** in a new tab. They are external links; EmotionSense does not analyze their video content.

## API Documentation

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | Render the web interface. |
| `POST` | `/analyze` | Decode an image, detect faces, and return per-face predictions. |

### Request

Send `Content-Type: application/json` with a JSON object containing a non-empty `image` string. The value may be raw Base64 or an `image/*` Base64 data URL.

```json
{
  "image": "BASE64_IMAGE_DATA_OR_DATA_URL"
}
```

### Successful response fields

An `ok` response includes image dimensions, `face_count`, and a `faces` array. Each face has a `bounding_box` (`x`, `y`, `width`, `height`), `emotion`, `confidence`, `low_confidence`, and a `scores` object keyed by all seven labels. Responses also include `confidence_threshold` and flags identifying it as a heuristic and model scores as probabilities rather than accuracy.

If no faces are detected, the endpoint returns HTTP 200 with `status: "no_face_detected"`, the image dimensions, `face_count: 0`, and an empty `faces` array.

Example response for a 64×64 blank PNG:

```json
{
  "status": "no_face_detected",
  "image": {
    "width": 64,
    "height": 64
  },
  "face_count": 0,
  "faces": [],
  "confidence_threshold": 0.5,
  "confidence_threshold_is_heuristic": true,
  "confidence_is_model_probability_not_accuracy": true
}
```

### Error response

Errors use `status: "error"` and an `error` object containing a `code` and user-facing `message`. For example, a missing image returns HTTP 400:

```json
{
  "status": "error",
  "error": {
    "code": "missing_image",
    "message": "A non-empty Base64 image is required in the image field."
  }
}
```

| HTTP status | Error code | Example cause |
|---:|---|---|
| 400 | `invalid_json` | Invalid JSON, non-object JSON, or unsupported request content type. |
| 400 | `missing_image` | Missing, non-string, or empty `image` field. |
| 400 | `invalid_image` | Invalid Base64 or data that OpenCV cannot decode as an image. |
| 413 | `request_too_large` | Request body exceeds 5 MiB. |
| 413 | `image_too_large` | Decoded image exceeds a dimension or pixel limit. |
| 500 | `analysis_failed` | Unexpected inference or analysis failure; details are logged server-side. |

## Project Directory Structure

```text
EmotionSense/
├── app.py                    # Flask routes, image validation and inference
├── emotion_config.py         # Seven labels and class-index mapping
├── train_model.py            # CNN definition and optional training
├── evaluate_model.py         # Quick/full sample evaluation
├── requirements.txt          # Python dependency ranges
├── README.md
├── .gitignore                # Excludes local model/data and generated files
├── templates/
│   └── index.html            # Flask-rendered interface
├── static/
│   ├── script.js             # Image upload, webcam capture and result UI
│   ├── wellness.js           # Rule-based wellness module
│   └── style.css             # Interface styles
└── model/                    # Local-only assets; excluded from Git
    ├── emotion_model.h5      # Required for inference; not distributed
    └── dataset/              # Required only for training/evaluation
```

The model, dataset, virtual environments, caches, local test images, and `PROJECT_ANALYSIS.md` are excluded from Git. The model and dataset must be obtained separately under terms that permit their use.

## Prerequisites and Installation

- Python 3.11 (64-bit recommended).
- A compatible TensorFlow wheel for your operating system and CPU architecture.
- A webcam for webcam analysis only.
- The model file at `model/emotion_model.h5` before starting the application.

Create and activate a virtual environment from the repository root.

### Windows PowerShell

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If activation is blocked by the current PowerShell policy, allow it for the current process and activate again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

### Linux and macOS

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

TensorFlow wheel availability varies by operating system and processor architecture. These commands do not guarantee package support for every platform.

## Model and Dataset Setup

The existing local model is **10,111,040 bytes** and must be placed at:

```text
model/emotion_model.h5
```

It is not distributed in this repository and is excluded from Git because its origin and redistribution rights have not been verified. This project provides no verified model download URL. Obtain a model only from a source whose terms permit your intended use. A fresh clone cannot run inference until a compatible model file is supplied.

The dataset is also not distributed. To train, obtain an appropriately licensed dataset and arrange images as follows:

```text
model/
└── dataset/
    ├── train/
    │   ├── angry/
    │   ├── disgust/
    │   ├── fear/
    │   ├── happy/
    │   ├── neutral/
    │   ├── sad/
    │   └── surprise/
    └── test/
        ├── angry/
        ├── disgust/
        ├── fear/
        ├── happy/
        ├── neutral/
        ├── sad/
        └── surprise/
```

The training script uses the `test/` split as validation. It does not provide an independent test split. Its default candidate output is not loaded by the application automatically; review a candidate and place the selected model at `model/emotion_model.h5` before running inference. Do not redistribute model or dataset files until their respective rights are confirmed.

## Running the Application

With the virtual environment active and the model in place:

```bash
python app.py
```

Open [http://127.0.0.1:5000/](http://127.0.0.1:5000/) in a browser. The app uses Flask's development server for local use; it is not a production deployment configuration.

## How to Use

### Analyze an image

1. Open **Image Analysis**.
2. Select **Upload Image** or drop a JPG/PNG file into the upload area.
3. Review the preview and select **Analyze Image**.
4. Review the face boxes, detected expressions, model probabilities, and class scores.
5. For multiple detected faces, select a face control to view its scores and corresponding highlighted box.
6. Use **Change Image** or **Clear** to replace the input or reset the results.

### Analyze webcam frames

1. Open **Live Webcam** and select **Start Camera**; grant browser permission.
2. Select **Start Analysis** to begin sending frames for analysis.
3. Use **Pause Analysis**, **Resume Analysis**, or **Stop Camera** as needed.

### Explore wellness activities

After a prediction, review the optional recommendations. Use the activity controls to open instructions or start supported breathing/grounding activities. Optional tutorial links open a YouTube search in a new tab.

## Input Validation and Security

- The browser accepts `.jpg`, `.jpeg`, and `.png` files up to **20 MiB** and checks that the image can be decoded.
- The browser prepares a copy when needed to satisfy server limits: **5 MiB request body**, **4096 pixels per side**, and **16 megapixels**.
- The server strictly decodes Base64, rejects undecodable image data, validates decoded dimensions, and processes no more than **10 faces by default**.
- `EMOTIONSENSE_MAX_FACES` must be a positive integer. `EMOTIONSENSE_CONFIDENCE_THRESHOLD` must be between 0 and 1; its default is `0.50` and is a heuristic only.
- Invalid JSON/image requests receive structured errors. The model and OpenCV face detector are loaded at application startup.
- The application does not configure authentication, rate limiting, or a production WSGI server. Image dimensions are checked after OpenCV decodes the upload; keep the development server local rather than exposing it directly to untrusted public traffic.
- Webcam access is available only in a secure browser context: `localhost` or HTTPS.

## Testing and Verification

The following checks have been executed in the development workspace:

- Python syntax compilation for the application, training, evaluation, and configuration scripts.
- `node --check` for both frontend JavaScript files.
- Flask test-client checks: `GET /` returned HTTP 200; missing-image and invalid-image requests returned HTTP 400; a valid blank image returned `no_face_detected`.
- Local model load confirmed input `(None, 48, 48, 1)`, output `(None, 7)`, and 839,047 parameters.
- Training and validation generators confirmed the class-index mapping and image counts in [Dataset Details](#dataset-details).
- A quick evaluation run completed on 350 selected validation images; its sample-only result is documented above.

The project maintainer has manually verified image upload, single- and multiple-face detection, expression classification, wellness recommendations, YouTube search links, and no-face handling. Physical webcam behavior and compatibility across camera hardware/browser combinations still require testing on the target device.

## Known Limitations

- The recorded quick validation sample reported 43.71% sample accuracy; it is not representative of all users or an independent test. The model's training provenance and historical class mapping are not verified.
- The dataset is imbalanced, and the model can confuse classes. No claim of calibrated probabilities or real-world accuracy is made.
- Haar Cascade is a frontal-face detector and can miss faces or return false detections. Pose, occlusion, lighting, image quality, face size, and crop differences can affect results.
- At most 10 detections are processed per image by default. Faces are not tracked across frames, and no temporal smoothing is applied.
- Webcam analysis samples frames asynchronously rather than processing every camera frame. A camera, browser permission, supported browser APIs, and `localhost` or HTTPS are required.
- The `test/` dataset split is used for validation, not as an independent final test set.
- The model and dataset are local assets with unverified provenance and licensing. No source-code `LICENSE` file is included.

## Privacy and Responsible Use

The browser displays a local preview after file selection. It sends a prepared image copy to the configured EmotionSense server only when the user selects **Analyze Image**. Webcam access begins only after **Start Camera**, and frame analysis begins only after **Start Analysis**. The application processes submitted images and frames in memory and does not intentionally write them to disk. Wellness journal text and activity state remain in the browser; the app has no database or account system.

When hosted remotely, uploaded images and webcam frames are transmitted to that server. Use HTTPS and clearly disclose the transfer; hosting, proxy, and infrastructure logging behavior is outside this application's control.

Predictions describe visual patterns in an image, not a person's feelings, intent, personality, or mental-health status. Do not use the output for diagnosis or consequential decisions.

## Troubleshooting

| Issue | What to check |
|---|---|
| Application reports a missing model | Obtain a model you are permitted to use and place it at `model/emotion_model.h5`. The repository does not supply a verified download. |
| Python import or dependency error | Confirm Python 3.11 and the project virtual environment are active, then run `python -m pip install -r requirements.txt`. Check TensorFlow wheel compatibility with the OS and processor architecture. |
| Camera permission or device error | Connect/enable a camera, allow browser permission, close other camera apps, and use `localhost` or HTTPS. Camera access is requested only after **Start Camera**. |
| No face detected | Try a clear, front-facing image with a visible, adequately lit face. Haar Cascade may miss profiles, occluded faces, or small faces. |
| Image rejected as unsupported or too large | Use JPG/PNG in the browser, keep the source file within 20 MiB, and ensure the prepared request/image dimensions fit the documented server limits. |
| Training cannot find class folders | Check that both `model/dataset/train/` and `model/dataset/test/` contain all seven lowercase class directories. |

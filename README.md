<<<<<<< HEAD
# EmotionSense – Facial Expression Recognition System

EmotionSense is a Python Flask application that uses OpenCV and a TensorFlow/Keras convolutional neural network to classify facial expressions from uploaded images or live webcam captures.

This repository is intended to publish the EmotionSense source code and documentation only. The trained model and dataset are local assets and are not included in the repository.

## Key Features

- Static image upload and analysis
- Live webcam capture and analysis
- Seven-class facial expression classification
- Existing pretrained Keras model for inference
- Informational Flask web interface

## Technologies

- Python 3.11
- Flask
- OpenCV
- TensorFlow and Keras
- NumPy

## How It Works

The uploaded image or captured webcam frame is processed as a whole: it is converted to grayscale, resized to 48 x 48 pixels, normalized to the range [0, 1], and passed to `model/emotion_model.h5`. The application does not detect or crop faces, so the input should already frame a face appropriately. The model predicts one of:

- Angry
- Disgust
- Fear
- Happy
- Sad
- Surprise
- Neutral

The application also returns a rule-based text value: predictions labeled Sad, Neutral, or Fear produce “Possibly Depressed”; other labels produce “Low Risk.” This is informational only and is not a medical or clinical depression assessment.

## Project Structure

```text
app.py                 Flask entry point and inference endpoint
train_model.py         CNN training script
model/
  emotion_model.h5     Required local model; not included in the repository
  dataset/              Required local training data; not included
templates/
  index.html           Web interface
static/
  script.js            Image upload and webcam JavaScript
  style.css            Interface styles
requirements.txt       Python dependencies
```

## Prerequisites

- Windows
- Python 3.11
- Camera access for webcam predictions

## Windows Setup

Open PowerShell in the project directory. To use the existing virtual environment:

```powershell
.venv\Scripts\Activate.ps1
```

For a fresh setup only, create and populate a virtual environment:

```powershell
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

If PowerShell blocks virtual-environment activation, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\Activate.ps1
```

## Run the Application

```powershell
python app.py
```

Open `http://127.0.0.1:5000/` in a browser.

## Static Image Prediction

1. Open the application.
2. Select an image with the file input.
3. The browser sends the image to `/analyze`.
4. The detected emotion is displayed in the Results section.

## Webcam Prediction

1. Open the application in a browser on a device with camera access.
2. Select **Start Webcam** and allow camera permission.
3. Select **Capture & Analyze** to send the current frame for prediction. Predictions are made on demand, not continuously.
4. Camera access requires localhost or HTTPS.

The server requires no API key or external service.

## Dataset and Model

The trained model and dataset are not included in this repository. Before running the application, obtain the trained model separately and place it at `model/emotion_model.h5`; the application loads this file at startup and requires it for predictions. To train a model, obtain the dataset separately and place its training and testing images under `model/dataset/train/` and `model/dataset/test/`, organized by emotion. No download link is provided here.

## Known Limitations

- Webcam access depends on browser permissions and available hardware.
- The rule-based depression text is informational and is not a clinical result.
- The application does not locate or crop faces; input framing affects predictions.

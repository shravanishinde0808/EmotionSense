import argparse
import random
import time
from pathlib import Path

import cv2
import numpy as np
from keras.models import load_model

from emotion_config import EMOTION_LABELS


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model" / "emotion_model.h5"
DATASET_DIR = BASE_DIR / "model" / "dataset" / "test"
INPUT_SHAPE = (48, 48, 1)
OUTPUT_COUNT = len(EMOTION_LABELS)
CONFIDENCE_THRESHOLD = 0.50
BATCH_SIZE = 64

# This is the plausible former ordering identified from project history.
# It is not presented as historically proven metadata.
PREVIOUS_LABEL_ORDER = ("Angry", "Disgust", "Fear", "Happy", "Sad", "Neutral", "Surprise")


def verify_configuration(model):
    if tuple(model.input_shape) != (None, 48, 48, 1):
        raise RuntimeError(
            f"Unexpected model input shape: {model.input_shape}; "
            "expected (None, 48, 48, 1)"
        )
    if tuple(model.output_shape) != (None, 7):
        raise RuntimeError(
            f"Unexpected model output shape: {model.output_shape}; "
            "expected (None, 7)"
        )


def collect_images():
    if not DATASET_DIR.is_dir():
        raise FileNotFoundError(f"Validation dataset directory not found: {DATASET_DIR}")

    label_to_paths = {}
    for index, label in enumerate(EMOTION_LABELS):
        folder = DATASET_DIR / label.lower()
        if not folder.is_dir():
            raise FileNotFoundError(f"Missing validation class directory: {folder}")
        paths = sorted(
            path for path in folder.iterdir()
            if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png"}
        )
        label_to_paths[index] = paths
    return label_to_paths


def stratified_quick_sample(label_to_paths, seed, per_class):
    random.seed(seed)
    selected = []
    for label_index in range(OUTPUT_COUNT):
        paths = list(label_to_paths[label_index])
        random.shuffle(paths)
        selected.extend((path, label_index) for path in paths[:per_class])
    random.shuffle(selected)
    return selected


def full_sample(label_to_paths):
    selected = []
    for label_index in range(OUTPUT_COUNT):
        selected.extend((path, label_index) for path in label_to_paths[label_index])
    return selected


def read_prepared_image(path):
    image = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
    if image is None:
        return None
    resized = cv2.resize(image, (48, 48), interpolation=cv2.INTER_AREA)
    return resized.astype(np.float32).reshape(48, 48, 1) / 255.0


def evaluate(model, samples):
    actual = []
    predicted = []
    confidences = []
    skipped = 0
    inference_seconds = 0.0
    batch_images = []
    batch_actual = []

    def predict_batch():
        nonlocal inference_seconds, skipped
        if not batch_images:
            return
        model_input = np.asarray(batch_images, dtype=np.float32)
        started = time.perf_counter()
        scores = np.asarray(model.predict(model_input, verbose=0))
        inference_seconds += time.perf_counter() - started
        if scores.shape != (len(batch_images), OUTPUT_COUNT):
            raise RuntimeError(
                f"Unexpected prediction batch shape: {scores.shape}; "
                f"expected {(len(batch_images), OUTPUT_COUNT)}"
            )
        indices = np.argmax(scores, axis=1)
        prediction_confidence = np.max(scores, axis=1)
        predicted.extend(indices.tolist())
        confidences.extend(prediction_confidence.tolist())
        actual.extend(batch_actual)
        batch_images.clear()
        batch_actual.clear()

    for path, actual_index in samples:
        prepared = read_prepared_image(path)
        if prepared is None:
            skipped += 1
            continue
        batch_images.append(prepared)
        batch_actual.append(actual_index)
        if len(batch_images) >= BATCH_SIZE:
            predict_batch()
    predict_batch()

    return (
        np.asarray(actual, dtype=np.int64),
        np.asarray(predicted, dtype=np.int64),
        np.asarray(confidences, dtype=np.float64),
        skipped,
        inference_seconds,
    )


def calculate_metrics(actual, predicted):
    confusion = np.zeros((OUTPUT_COUNT, OUTPUT_COUNT), dtype=np.int64)
    for truth, guess in zip(actual, predicted):
        confusion[truth, guess] += 1

    precision = np.zeros(OUTPUT_COUNT, dtype=np.float64)
    recall = np.zeros(OUTPUT_COUNT, dtype=np.float64)
    f1 = np.zeros(OUTPUT_COUNT, dtype=np.float64)
    support = np.zeros(OUTPUT_COUNT, dtype=np.int64)

    for index in range(OUTPUT_COUNT):
        support[index] = confusion[index].sum()
        true_positive = confusion[index, index]
        predicted_count = confusion[:, index].sum()
        precision[index] = true_positive / predicted_count if predicted_count else 0.0
        recall[index] = true_positive / support[index] if support[index] else 0.0
        if precision[index] + recall[index]:
            f1[index] = 2 * precision[index] * recall[index] / (precision[index] + recall[index])

    macro_precision = float(precision.mean())
    macro_recall = float(recall.mean())
    macro_f1 = float(f1.mean())
    weighted_f1 = float(
        np.average(f1, weights=support) if support.sum() else 0.0
    )
    accuracy = float(np.mean(actual == predicted)) if len(actual) else 0.0
    return {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "support": support,
        "macro_precision": macro_precision,
        "macro_recall": macro_recall,
        "macro_f1": macro_f1,
        "weighted_f1": weighted_f1,
        "confusion": confusion,
    }


def evaluate_pipeline_b(model, label_to_paths):
    face_cascade_path = (
        Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml"
    )
    detector = cv2.CascadeClassifier(str(face_cascade_path))
    if detector.empty():
        return "Face detector unavailable", 0, 0, 0

    detection_successes = 0
    classification_errors = 0
    checked = 0
    for label_index in range(OUTPUT_COUNT):
        for path in label_to_paths[label_index][:2]:
            image = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
            if image is None:
                continue
            checked += 1
            detections = detector.detectMultiScale(
                image, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30)
            )
            if len(detections) == 0:
                continue

            detection_successes += 1
            x, y, width, height = detections[0]
            crop = image[max(0, y):y + height, max(0, x):x + width]
            if crop.size == 0:
                continue
            prepared = cv2.resize(crop, (48, 48), interpolation=cv2.INTER_AREA)
            prepared = prepared.astype(np.float32).reshape(1, 48, 48, 1) / 255.0
            score = np.asarray(model.predict(prepared, verbose=0))[0]
            if int(np.argmax(score)) != label_index:
                classification_errors += 1

    return "Completed", checked, detection_successes, classification_errors


def print_report(metrics, actual_count, skipped, inference_seconds, actual, predicted, confidences, pipeline_b):
    print("\nEvaluation results")
    print(f"Successfully evaluated: {actual_count}")
    print(f"Skipped unreadable/invalid images: {skipped}")
    print(f"Overall sample accuracy: {metrics['accuracy']:.4f}")
    print("\nPer-class metrics:")
    print("Class      Precision  Recall  F1-score  Samples")
    for index, label in enumerate(EMOTION_LABELS):
        print(
            f"{label:<10} "
            f"{metrics['precision'][index]:.4f}     "
            f"{metrics['recall'][index]:.4f}  "
            f"{metrics['f1'][index]:.4f}    "
            f"{metrics['support'][index]}"
        )
    print(f"\nMacro precision: {metrics['macro_precision']:.4f}")
    print(f"Macro recall: {metrics['macro_recall']:.4f}")
    print(f"Macro F1: {metrics['macro_f1']:.4f}")
    print(f"Weighted F1: {metrics['weighted_f1']:.4f}")
    print(f"Approximate inference time: {inference_seconds:.3f} seconds")
    print(f"Average batch-free inference time: "
          f"{(inference_seconds / actual_count * 1000.0):.3f} ms/sample"
          if actual_count else "N/A")

    print("\nConfusion matrix (rows=actual, columns=predicted):")
    print("           " + " ".join(f"{label[:4]:>6}" for label in EMOTION_LABELS))
    for index, row in enumerate(metrics["confusion"]):
        print(f"{EMOTION_LABELS[index][:9]:>10} " + " ".join(f"{value:6d}" for value in row))

    confusion = metrics["confusion"].copy()
    np.fill_diagonal(confusion, 0)
    confused_pairs = []
    for actual_index in range(OUTPUT_COUNT):
        for predicted_index in range(OUTPUT_COUNT):
            count = int(confusion[actual_index, predicted_index])
            if count:
                confused_pairs.append((count, actual_index, predicted_index))
    confused_pairs.sort(reverse=True)
    print("\nMost frequently confused expression pairs:")
    for count, actual_index, predicted_index in confused_pairs[:5]:
        print(
            f"- {EMOTION_LABELS[actual_index]} -> "
            f"{EMOTION_LABELS[predicted_index]}: {count}"
        )

    below = confidences < CONFIDENCE_THRESHOLD
    above = ~below
    below_percent = float(below.mean() * 100.0) if len(below) else 0.0
    above_accuracy = float(np.mean(actual[above] == predicted[above])) if above.any() else 0.0
    below_accuracy = float(np.mean(actual[below] == predicted[below])) if below.any() else 0.0
    print("\nConfidence threshold evaluation:")
    print(f"- Predictions below 0.50: {below_percent:.2f}%")
    print(f"- Accuracy above 0.50: {above_accuracy:.4f}")
    print(f"- Accuracy below 0.50: {below_accuracy:.4f}")

    previous_correct = sum(
        1
        for truth, prediction_index in zip(actual.tolist(), predicted.tolist())
        if EMOTION_LABELS[truth] == PREVIOUS_LABEL_ORDER[prediction_index]
    )
    previous_accuracy = previous_correct / len(actual) if len(actual) else 0.0
    print("\nClass-mapping comparison (same predicted indices):")
    print(f"- Corrected alphabetical mapping accuracy: {metrics['accuracy']:.4f}")
    print(
        f"- Plausible previous Sad/Neutral/Surprise ordering accuracy: "
        f"{previous_accuracy:.4f}"
    )
    print("- Historical mapping remains unconfirmed by saved model metadata.")

    status, checked, detections, pipeline_errors = pipeline_b
    print("\nPipeline B - Haar Cascade end-to-end proxy:")
    print(f"- Status: {status}")
    print(f"- 48 x 48 dataset images checked: {checked}")
    print(f"- Detections: {detections}")
    print(f"- Classification errors after first detected crop: {pipeline_errors}")
    print(
        "- Limitation: these tiny prepared images are not suitable substitutes "
        "for normal full-resolution photographs."
    )


def main():
    parser = argparse.ArgumentParser(
        description="Evaluate the existing EmotionSense CNN without retraining."
    )
    parser.add_argument(
        "--mode",
        choices=("quick", "full"),
        default="quick",
        help="quick uses 50 images per class when available; full uses all validation images",
    )
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--per-class", type=int, default=50)
    args = parser.parse_args()

    print(f"Loading model with inference-only settings: {MODEL_PATH}")
    model = load_model(MODEL_PATH, compile=False)
    verify_configuration(model)
    print(
        f"Model configuration: input={model.input_shape}, "
        f"output={model.output_shape}"
    )

    label_to_paths = collect_images()
    if args.mode == "quick":
        samples = stratified_quick_sample(
            label_to_paths, seed=args.seed, per_class=args.per_class
        )
        print(
            f"Quick evaluation: seed={args.seed}, "
            f"up to {args.per_class} per class, "
            f"selected={len(samples)}"
        )
    else:
        samples = full_sample(label_to_paths)
        print(f"Full evaluation: {len(samples)} validation images")

    actual, predicted, confidences, skipped, inference_seconds = evaluate(model, samples)
    metrics = calculate_metrics(actual, predicted)
    pipeline_b = evaluate_pipeline_b(model, label_to_paths)
    print_report(
        metrics,
        len(actual),
        skipped,
        inference_seconds,
        actual,
        predicted,
        confidences,
        pipeline_b,
    )


if __name__ == "__main__":
    main()

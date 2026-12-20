import argparse
import json
from pathlib import Path

from keras.callbacks import ModelCheckpoint
from keras.layers import Conv2D, Dense, Dropout, Flatten, MaxPooling2D
from keras.models import Sequential
from tensorflow.keras.preprocessing.image import ImageDataGenerator

from emotion_config import EMOTION_CLASS_INDICES, EMOTION_LABELS


BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "model"
TRAIN_DIR = MODEL_DIR / "dataset" / "train"
VALIDATION_DIR = MODEL_DIR / "dataset" / "test"
INPUT_DIMENSIONS = (48, 48, 1)
RESCALE = 1.0 / 255.0
BATCH_SIZE = 64
EPOCHS = 20
DEFAULT_OUTPUT_MODEL = MODEL_DIR / "emotion_model_candidate.h5"
PRODUCTION_MODEL = MODEL_DIR / "emotion_model.h5"


def validate_dataset_directories():
    for directory in (TRAIN_DIR, VALIDATION_DIR):
        if not directory.is_dir():
            raise FileNotFoundError(f"Required dataset directory not found: {directory}")
        for label in EMOTION_LABELS:
            class_directory = directory / label.lower()
            if not class_directory.is_dir():
                raise FileNotFoundError(
                    f"Missing expected class directory: {class_directory}"
                )


def build_model():
    model = Sequential([
        Conv2D(32, (3, 3), activation="relu", input_shape=INPUT_DIMENSIONS),
        MaxPooling2D(2, 2),
        Conv2D(64, (3, 3), activation="relu"),
        MaxPooling2D(2, 2),
        Flatten(),
        Dense(128, activation="relu"),
        Dropout(0.5),
        Dense(len(EMOTION_LABELS), activation="softmax"),
    ])
    model.compile(
        loss="categorical_crossentropy",
        optimizer="adam",
        metrics=["accuracy"],
    )
    return model


def create_generators():
    train_datagen = ImageDataGenerator(rescale=RESCALE)
    validation_datagen = ImageDataGenerator(rescale=RESCALE)

    train_generator = train_datagen.flow_from_directory(
        TRAIN_DIR,
        target_size=INPUT_DIMENSIONS[:2],
        color_mode="grayscale",
        class_mode="categorical",
        batch_size=BATCH_SIZE,
        classes=[label.lower() for label in EMOTION_LABELS],
        shuffle=True,
    )
    validation_generator = validation_datagen.flow_from_directory(
        VALIDATION_DIR,
        target_size=INPUT_DIMENSIONS[:2],
        color_mode="grayscale",
        class_mode="categorical",
        batch_size=BATCH_SIZE,
        classes=[label.lower() for label in EMOTION_LABELS],
        shuffle=False,
    )

    expected_mapping = EMOTION_CLASS_INDICES
    if train_generator.class_indices != expected_mapping:
        raise RuntimeError(
            f"Training class mapping mismatch: {train_generator.class_indices}"
        )
    if validation_generator.class_indices != expected_mapping:
        raise RuntimeError(
            f"Validation class mapping mismatch: "
            f"{validation_generator.class_indices}"
        )
    return train_generator, validation_generator


def save_training_metadata(output_model, history):
    metadata_path = output_model.with_suffix(".metadata.json")
    metadata = {
        "class_index_mapping": EMOTION_CLASS_INDICES,
        "class_order": list(EMOTION_LABELS),
        "input_dimensions": list(INPUT_DIMENSIONS),
        "preprocessing": {
            "color_mode": "grayscale",
            "target_size": list(INPUT_DIMENSIONS[:2]),
            "rescale": RESCALE,
        },
        "training_hyperparameters": {
            "batch_size": BATCH_SIZE,
            "epochs": EPOCHS,
            "loss": "categorical_crossentropy",
            "optimizer": "adam",
            "metrics": ["accuracy"],
        },
        "training_metrics": history.history,
        "model_architecture": "Sequential Conv2D(32), Conv2D(64), "
                              "Flatten, Dense(128), Dropout(0.5), Dense(7)",
        "model_output_path": str(output_model),
    }
    metadata_path.write_text(
        json.dumps(metadata, indent=2),
        encoding="utf-8",
    )
    return metadata_path


def parse_args():
    parser = argparse.ArgumentParser(
        description="Train the existing EmotionSense CNN architecture safely."
    )
    parser.add_argument(
        "--output-model",
        type=Path,
        default=DEFAULT_OUTPUT_MODEL,
        help="Future model output path (default: model/emotion_model_candidate.h5)",
    )
    parser.add_argument(
        "--replace-existing-model",
        action="store_true",
        help=f"Explicitly allow replacing {PRODUCTION_MODEL}",
    )
    return parser.parse_args()


def main():
    args = parse_args()
    validate_dataset_directories()

    output_model = args.output_model
    if not output_model.is_absolute():
        output_model = BASE_DIR / output_model
    if output_model.resolve() == PRODUCTION_MODEL.resolve():
        if not args.replace_existing_model:
            raise RuntimeError(
                "Refusing to overwrite model/emotion_model.h5. "
                "Use --replace-existing-model only after explicit approval."
            )

    train_generator, validation_generator = create_generators()
    model = build_model()
    checkpoint = ModelCheckpoint(
        str(output_model),
        monitor="val_accuracy",
        save_best_only=True,
    )
    history = model.fit(
        train_generator,
        validation_data=validation_generator,
        epochs=EPOCHS,
        callbacks=[checkpoint],
    )
    metadata_path = save_training_metadata(output_model, history)
    print(f"Training model saved under: {output_model}")
    print(f"Training metadata saved under: {metadata_path}")


if __name__ == "__main__":
    main()

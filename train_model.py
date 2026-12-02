from keras.models import Sequential
from keras.layers import Conv2D, MaxPooling2D, Flatten, Dense, Dropout
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from keras.callbacks import ModelCheckpoint
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / 'model'

# Define model
model = Sequential([
    Conv2D(32, (3,3), activation='relu', input_shape=(48,48,1)),
    MaxPooling2D(2,2),
    Conv2D(64, (3,3), activation='relu'),
    MaxPooling2D(2,2),
    Flatten(),
    Dense(128, activation='relu'),
    Dropout(0.5),
    Dense(7, activation='softmax')  # Assuming 7 emotion classes
])

model.compile(loss='categorical_crossentropy', optimizer='adam', metrics=['accuracy'])

# ✅ Update data directory paths
train_dir = MODEL_DIR / 'dataset' / 'train'
test_dir = MODEL_DIR / 'dataset' / 'test'

train_datagen = ImageDataGenerator(rescale=1./255)
test_datagen = ImageDataGenerator(rescale=1./255)

train_gen = train_datagen.flow_from_directory(
    train_dir,
    target_size=(48,48),
    color_mode='grayscale',
    class_mode='categorical',
    batch_size=64
)

test_gen = test_datagen.flow_from_directory(
    test_dir,
    target_size=(48,48),
    color_mode='grayscale',
    class_mode='categorical',
    batch_size=64
)

# Save best model only
checkpoint = ModelCheckpoint(str(MODEL_DIR / 'emotion_model.h5'), monitor='val_accuracy', save_best_only=True)

# Train the model
model.fit(train_gen, validation_data=test_gen, epochs=20, callbacks=[checkpoint])

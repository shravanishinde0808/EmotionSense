EMOTION_LABELS = (
    'Angry',
    'Disgust',
    'Fear',
    'Happy',
    'Neutral',
    'Sad',
    'Surprise',
)

EMOTION_CLASS_INDICES = {
    label.lower(): index
    for index, label in enumerate(EMOTION_LABELS)
}

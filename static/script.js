// static/js/script.js

const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const imageInput = document.getElementById('imageInput');
const emotionResult = document.getElementById('emotionResult');
const depressionResult = document.getElementById('depressionResult');

// Start the webcam
function startWebcam() {
  navigator.mediaDevices.getUserMedia({ video: true })
    .then((stream) => {
      video.srcObject = stream;
    })
    .catch((err) => {
      alert('Error accessing webcam: ' + err);
    });
}

// Capture and send the image to the backend
function captureAndSend() {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0);
  const imageData = canvas.toDataURL('image/jpeg');

  fetch('/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ image: imageData })
  })
    .then(response => response.json())
    .then(data => {
      emotionResult.textContent = 'Detected Emotion: ' + data.emotion;
      depressionResult.textContent = 'Depression Risk: ' + data.depression;
    })
    .catch(error => {
      console.error('Error:', error);
      alert('Error analyzing image');
    });
}

// If user uploads image
imageInput.addEventListener('change', function () {
  const file = this.files[0];
  const reader = new FileReader();

  reader.onload = function (e) {
    fetch('/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ image: e.target.result })
    })
      .then(response => response.json())
      .then(data => {
        emotionResult.textContent = 'Detected Emotion: ' + data.emotion;
        depressionResult.textContent = 'Depression Risk: ' + data.depression;
      })
      .catch(error => {
        console.error('Error:', error);
        alert('Error analyzing image');
      });
  }

  reader.readAsDataURL(file);
});

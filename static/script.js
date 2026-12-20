(() => {
  const EMOTION_ORDER = [
    'Angry',
    'Disgust',
    'Fear',
    'Happy',
    'Neutral',
    'Sad',
    'Surprise'
  ];
  const MAX_REQUEST_BYTES = 5 * 1024 * 1024;
  const MAX_IMAGE_DIMENSION = 4096;
  const MAX_IMAGE_PIXELS = 16_000_000;
  const MAX_SOURCE_FILE_BYTES = 20 * 1024 * 1024;
  const MAX_ANALYSIS_INTERVAL_MS = 850;
  const WEBCAM_RECOMMENDATION_STABILITY_FRAMES = 3;
  const WEBCAM_RECOMMENDATION_UPDATE_INTERVAL_MS = 5000;
  const WEBCAM_ERROR_LIMIT = 2;
  const JPEG_QUALITIES = [0.88, 0.78, 0.68];
  const IMAGE_MIME_TYPES = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png'
  };
  const REQUEST_JSON_OVERHEAD = new Blob([JSON.stringify({ image: '' })]).size;

  const ui = {
    imageModeTab: document.getElementById('imageModeTab'),
    webcamModeTab: document.getElementById('webcamModeTab'),
    imageModePanel: document.getElementById('imageModePanel'),
    webcamModePanel: document.getElementById('webcamModePanel'),
    imageDropZone: document.getElementById('imageDropZone'),
    imageInput: document.getElementById('imageInput'),
    uploadImageButton: document.getElementById('uploadImageButton'),
    imageWorkspace: document.getElementById('imageWorkspace'),
    imageVisualFrame: document.getElementById('imageVisualFrame'),
    imagePreview: document.getElementById('imagePreview'),
    imageOverlay: document.getElementById('imageOverlay'),
    imageFilename: document.getElementById('imageFilename'),
    imageDimensions: document.getElementById('imageDimensions'),
    imageStatus: document.getElementById('imageStatus'),
    analyzeImageButton: document.getElementById('analyzeImageButton'),
    changeImageButton: document.getElementById('changeImageButton'),
    clearImageButton: document.getElementById('clearImageButton'),
    webcamPlaceholder: document.getElementById('webcamPlaceholder'),
    webcamStage: document.getElementById('webcamStage'),
    webcamVideo: document.getElementById('webcamVideo'),
    webcamOverlay: document.getElementById('webcamOverlay'),
    cameraStatusIndicator: document.getElementById('cameraStatusIndicator'),
    cameraStatus: document.getElementById('cameraStatus'),
    startCameraButton: document.getElementById('startCameraButton'),
    startAnalysisButton: document.getElementById('startAnalysisButton'),
    pauseAnalysisButton: document.getElementById('pauseAnalysisButton'),
    resumeAnalysisButton: document.getElementById('resumeAnalysisButton'),
    stopCameraButton: document.getElementById('stopCameraButton'),
    resultStatusBadge: document.getElementById('resultStatusBadge'),
    resultStatusMessage: document.getElementById('resultStatusMessage'),
    resultsEmpty: document.getElementById('resultsEmpty'),
    resultsContent: document.getElementById('resultsContent'),
    faceCountText: document.getElementById('faceCountText'),
    faceSelector: document.getElementById('faceSelector'),
    expressionName: document.getElementById('expressionName'),
    confidenceValue: document.getElementById('confidenceValue'),
    lowConfidenceNotice: document.getElementById('lowConfidenceNotice'),
    lowConfidenceText: document.getElementById('lowConfidenceText'),
    scoreDistribution: document.getElementById('scoreDistribution')
  };

  const state = {
    mode: 'image',
    selectedFile: null,
    previewUrl: null,
    previewImage: null,
    imageDimensions: null,
    imageSelectionGeneration: 0,
    imageRequestGeneration: 0,
    imageRequest: null,
    cameraStatus: 'idle',
    cameraGeneration: 0,
    webcamStream: null,
    analysisStatus: 'idle',
    webcamGeneration: 0,
    webcamTimer: null,
    webcamRequest: null,
    webcamCycleActive: false,
    webcamFailures: 0,
    recommendationCandidate: null,
    recommendationStableFrames: 0,
    lastRecommendationUpdateAt: 0,
    generalRecommendationShown: false,
    latestResult: null,
    selectedFaceIndex: 0
  };

  const processingCanvas = document.createElement('canvas');

  function setResultBadge(label, modifier) {
    ui.resultStatusBadge.textContent = label;
    ui.resultStatusBadge.classList.remove('is-running', 'is-warning', 'is-error');
    if (modifier) ui.resultStatusBadge.classList.add(modifier);
  }

  function setImageStatus(message, modifier) {
    ui.imageStatus.textContent = message;
    ui.imageStatus.classList.remove('is-error', 'is-success');
    if (modifier) ui.imageStatus.classList.add(modifier);
  }

  function setCameraStatus(message) {
    ui.cameraStatus.textContent = message;
    ui.cameraStatus.classList.remove('is-error');
    ui.cameraStatusIndicator.classList.remove('is-active', 'is-warning', 'is-error');

    if (state.cameraStatus === 'active') {
      ui.cameraStatusIndicator.classList.add('is-active');
    } else if (state.cameraStatus === 'starting') {
      ui.cameraStatusIndicator.classList.add('is-warning');
    } else if (state.cameraStatus === 'error') {
      ui.cameraStatusIndicator.classList.add('is-error');
      ui.cameraStatus.classList.add('is-error');
    }
  }

  function clearCanvas(canvas) {
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);
    canvas.width = 0;
    canvas.height = 0;
  }

  function clearOverlayCanvases() {
    clearCanvas(ui.imageOverlay);
    clearCanvas(ui.webcamOverlay);
  }

  function resetWebcamRecommendations() {
    state.recommendationCandidate = null;
    state.recommendationStableFrames = 0;
    state.lastRecommendationUpdateAt = 0;
    state.generalRecommendationShown = false;
  }

  function processWebcamRecommendations(face) {
    if (!face || face.low_confidence) {
      state.recommendationCandidate = null;
      state.recommendationStableFrames = 0;
      state.lastRecommendationUpdateAt = 0;
      if (window.WellnessSpace && !state.generalRecommendationShown) {
        window.WellnessSpace.updatePrediction({
          status: 'ok',
          source: 'webcam',
          face
        });
        state.generalRecommendationShown = true;
      }
      return;
    }

    state.generalRecommendationShown = false;
    if (state.recommendationCandidate !== face.emotion) {
      state.recommendationCandidate = face.emotion;
      state.recommendationStableFrames = 1;
      return;
    }

    state.recommendationStableFrames += 1;
    if (state.recommendationStableFrames < WEBCAM_RECOMMENDATION_STABILITY_FRAMES) return;

    const now = performance.now();
    if (now - state.lastRecommendationUpdateAt < WEBCAM_RECOMMENDATION_UPDATE_INTERVAL_MS) return;
    state.lastRecommendationUpdateAt = now;
    if (window.WellnessSpace) {
      window.WellnessSpace.updatePrediction({
        status: 'ok',
        source: 'webcam',
        face
      });
    }
  }

  function clearResults(message, badge = 'Ready', modifier) {
    state.latestResult = null;
    state.selectedFaceIndex = 0;
    if (window.WellnessSpace) {
      window.WellnessSpace.updatePrediction({ status: 'no_face' });
    }
    ui.resultsContent.hidden = true;
    ui.resultsEmpty.hidden = false;
    ui.resultsEmpty.querySelector('p').textContent = 'Predictions will appear here';
    ui.resultsEmpty.querySelector('span:last-child').textContent =
      'Scores are model probabilities, not accuracy measurements.';
    ui.faceSelector.replaceChildren();
    ui.faceSelector.hidden = true;
    ui.scoreDistribution.replaceChildren();
    ui.faceCountText.textContent = '0 faces';
    ui.expressionName.textContent = '—';
    ui.confidenceValue.textContent = '—';
    ui.lowConfidenceNotice.hidden = true;
    ui.resultStatusMessage.textContent =
      message || 'Choose an image or start a camera session to see results.';
    setResultBadge(badge, modifier);
    clearOverlayCanvases();
  }

  function showEmptyResult(title, detail, badge, modifier, statusMessage) {
    state.latestResult = null;
    state.selectedFaceIndex = 0;
    if (window.WellnessSpace) {
      window.WellnessSpace.updatePrediction({ status: 'no_face' });
    }
    ui.resultsContent.hidden = true;
    ui.resultsEmpty.hidden = false;
    ui.resultsEmpty.querySelector('p').textContent = title;
    ui.resultsEmpty.querySelector('span:last-child').textContent = detail;
    ui.faceCountText.textContent = '0 faces';
    ui.faceSelector.replaceChildren();
    ui.faceSelector.hidden = true;
    ui.expressionName.textContent = '—';
    ui.confidenceValue.textContent = '—';
    ui.lowConfidenceNotice.hidden = true;
    ui.scoreDistribution.replaceChildren();
    ui.resultStatusMessage.textContent = statusMessage;
    setResultBadge(badge, modifier);
    clearOverlayCanvases();
  }

  function setImageBusy(isBusy) {
    ui.analyzeImageButton.disabled = isBusy || !state.selectedFile;
    ui.changeImageButton.disabled = isBusy;
    ui.clearImageButton.disabled = isBusy;
    ui.analyzeImageButton.textContent = isBusy ? 'Analyzing…' : 'Analyze Image';
  }

  function cancelImageRequest() {
    state.imageRequestGeneration += 1;
    if (state.imageRequest) {
      state.imageRequest.abort();
      state.imageRequest = null;
    }
    setImageBusy(false);
  }

  function stopWebcamTimer() {
    if (state.webcamTimer !== null) {
      window.clearTimeout(state.webcamTimer);
      state.webcamTimer = null;
    }
  }

  function updateCameraControls() {
    const starting = state.cameraStatus === 'starting';
    const active = state.cameraStatus === 'active';
    const running = state.analysisStatus === 'running';
    const paused = state.analysisStatus === 'paused';

    ui.startCameraButton.hidden = active;
    ui.startCameraButton.disabled = starting;
    ui.startCameraButton.textContent = starting ? 'Starting Camera…' : 'Start Camera';
    ui.startAnalysisButton.hidden = !active || running || paused;
    ui.pauseAnalysisButton.hidden = !active || !running;
    ui.resumeAnalysisButton.hidden = !active || !paused;
    ui.stopCameraButton.hidden = !active && !starting;
  }

  function updateMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode;

    cancelImageRequest();
    if (mode === 'image') {
      stopCamera('Camera stopped after switching to image analysis.');
    } else {
      clearResults('Start the camera when ready, then start analysis.', 'Camera off');
      setCameraStatus('Camera is off.');
    }

    const imageSelected = mode === 'image';
    ui.imageModeTab.classList.toggle('is-active', imageSelected);
    ui.webcamModeTab.classList.toggle('is-active', !imageSelected);
    ui.imageModeTab.setAttribute('aria-selected', String(imageSelected));
    ui.webcamModeTab.setAttribute('aria-selected', String(!imageSelected));
    ui.imageModeTab.tabIndex = imageSelected ? 0 : -1;
    ui.webcamModeTab.tabIndex = imageSelected ? -1 : 0;
    ui.imageModePanel.hidden = !imageSelected;
    ui.webcamModePanel.hidden = imageSelected;
    clearResults(
      imageSelected
        ? 'Choose an image or analyze the selected image.'
        : 'Start the camera when ready, then start analysis.',
      imageSelected ? 'Ready' : 'Camera off'
    );
  }

  function isSupportedImage(file) {
    const extension = file.name.split('.').pop().toLowerCase();
    const expectedType = IMAGE_MIME_TYPES[extension];
    if (!expectedType) return false;
    return !file.type || file.type === expectedType;
  }

  function resetPreview() {
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = null;
    }
    state.selectedFile = null;
    state.previewImage = null;
    state.imageDimensions = null;
    ui.imagePreview.removeAttribute('src');
    ui.imagePreview.alt = '';
    ui.imageFilename.textContent = '';
    ui.imageDimensions.textContent = '';
    ui.imageWorkspace.hidden = true;
    ui.imageDropZone.hidden = false;
    ui.imageInput.value = '';
    ui.analyzeImageButton.disabled = true;
    ui.analyzeImageButton.textContent = 'Analyze Image';
    ui.changeImageButton.disabled = false;
    ui.clearImageButton.disabled = false;
    clearCanvas(ui.imageOverlay);
  }

  function showImageValidationError(message) {
    setImageStatus(message, 'is-error');
    showEmptyResult(
      'Invalid image',
      'Choose a supported image and try again.',
      'Invalid image',
      'is-error',
      message
    );
  }

  async function handleImageFile(file) {
    if (!file) return;

    cancelImageRequest();
    const selectionGeneration = ++state.imageSelectionGeneration;
    resetPreview();
    clearResults('Preparing image preview…', 'Loading');
    setImageStatus('Checking the selected image…');

    if (!isSupportedImage(file)) {
      showImageValidationError('Choose a JPG or PNG image.');
      return;
    }
    if (file.size === 0) {
      showImageValidationError('This file is empty. Choose another image.');
      return;
    }
    if (file.size > MAX_SOURCE_FILE_BYTES) {
      showImageValidationError('This image is over 20 MB. Choose a smaller file.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const decodedImage = new Image();
      decodedImage.src = objectUrl;
      await decodedImage.decode();
      if (selectionGeneration !== state.imageSelectionGeneration) {
        URL.revokeObjectURL(objectUrl);
        return;
      }
      if (!decodedImage.naturalWidth || !decodedImage.naturalHeight) {
        throw new Error('The image has no readable dimensions.');
      }

      state.selectedFile = file;
      state.previewUrl = objectUrl;
      state.previewImage = decodedImage;
      state.imageDimensions = {
        width: decodedImage.naturalWidth,
        height: decodedImage.naturalHeight
      };
      ui.imagePreview.src = objectUrl;
      ui.imagePreview.alt = `Preview of ${file.name}`;
      ui.imageFilename.textContent = file.name;
      ui.imageFilename.title = file.name;
      ui.imageDimensions.textContent =
        `${decodedImage.naturalWidth.toLocaleString()} × ${decodedImage.naturalHeight.toLocaleString()} px`;
      ui.imageDropZone.hidden = true;
      ui.imageWorkspace.hidden = false;
      setImageBusy(false);
      setImageStatus('Image ready. Select Analyze Image when you want to continue.', 'is-success');
      clearResults('Ready to analyze the selected image.', 'Ready');
    } catch (_error) {
      URL.revokeObjectURL(objectUrl);
      if (selectionGeneration !== state.imageSelectionGeneration) return;
      resetPreview();
      showImageValidationError('This image could not be decoded. Choose a valid JPG or PNG.');
    }
  }

  function readBlobAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('The image could not be read.'));
      reader.readAsDataURL(blob);
    });
  }

  function canvasToBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('The image could not be prepared for upload.'));
      }, 'image/jpeg', quality);
    });
  }

  function requestBodySize(dataUrl) {
    return new Blob([JSON.stringify({ image: dataUrl })]).size;
  }

  function estimatedRequestBodySize(blob, prefix) {
    const base64Size = 4 * Math.ceil(blob.size / 3);
    return REQUEST_JSON_OVERHEAD + prefix.length + base64Size;
  }

  async function encodeCanvasSource(source, sourceWidth, sourceHeight) {
    const dimensionScale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / sourceWidth,
      MAX_IMAGE_DIMENSION / sourceHeight,
      Math.sqrt(MAX_IMAGE_PIXELS / (sourceWidth * sourceHeight))
    );
    let scale = dimensionScale;

    for (let resizePass = 0; resizePass < 6; resizePass += 1) {
      let width = Math.max(1, Math.round(sourceWidth * scale));
      let height = Math.max(1, Math.round(sourceHeight * scale));
      if (
        width > MAX_IMAGE_DIMENSION ||
        height > MAX_IMAGE_DIMENSION ||
        width * height > MAX_IMAGE_PIXELS
      ) {
        const correction = Math.min(
          MAX_IMAGE_DIMENSION / width,
          MAX_IMAGE_DIMENSION / height,
          Math.sqrt(MAX_IMAGE_PIXELS / (width * height))
        );
        width = Math.max(1, Math.floor(width * correction));
        height = Math.max(1, Math.floor(height * correction));
      }
      processingCanvas.width = width;
      processingCanvas.height = height;
      const context = processingCanvas.getContext('2d');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.drawImage(source, 0, 0, width, height);

      for (const quality of JPEG_QUALITIES) {
        const blob = await canvasToBlob(processingCanvas, quality);
        if (estimatedRequestBodySize(blob, 'data:image/jpeg;base64,') > MAX_REQUEST_BYTES) {
          continue;
        }
        const dataUrl = await readBlobAsDataUrl(blob);
        if (requestBodySize(dataUrl) <= MAX_REQUEST_BYTES) {
          return { dataUrl, width, height, resized: true };
        }
      }
      scale *= 0.84;
    }

    throw new Error('This image is too large to prepare safely. Choose a smaller image.');
  }

  async function prepareImagePayload(file, previewImage) {
    const { width, height } = state.imageDimensions;
    const dimensionsWithinLimit =
      width <= MAX_IMAGE_DIMENSION &&
      height <= MAX_IMAGE_DIMENSION &&
      width * height <= MAX_IMAGE_PIXELS;
    const conservativeBinaryLimit = Math.floor((MAX_REQUEST_BYTES - 512) * 3 / 4);

    if (dimensionsWithinLimit && file.size <= conservativeBinaryLimit) {
      const dataUrl = await readBlobAsDataUrl(file);
      if (requestBodySize(dataUrl) <= MAX_REQUEST_BYTES) {
        return { dataUrl, width, height, resized: false };
      }
    }
    return encodeCanvasSource(previewImage, width, height);
  }

  async function postAnalysis(dataUrl, signal) {
    let response;
    try {
      response = await fetch('/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl }),
        signal
      });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      const networkError = new Error('Cannot reach the analysis server. Check that the app is running and try again.');
      networkError.code = 'network_error';
      throw networkError;
    }

    let data;
    try {
      data = await response.json();
    } catch (_error) {
      throw new Error('The server returned an unreadable response. Please try again.');
    }

    if (!response.ok || !data || data.status === 'error') {
      const apiError = data && data.error ? data.error : {};
      const error = new Error(apiError.message || 'Image analysis failed.');
      error.code = apiError.code || 'analysis_failed';
      throw error;
    }
    return validateAnalysisResponse(data);
  }

  function validateAnalysisResponse(data) {
    if (data.status === 'no_face_detected') {
      return data;
    }
    if (
      data.status !== 'ok' ||
      !data.image ||
      !Number.isFinite(data.image.width) ||
      !Number.isFinite(data.image.height) ||
      data.image.width < 1 ||
      data.image.height < 1 ||
      !Array.isArray(data.faces) ||
      data.faces.length < 1 ||
      data.faces.length !== data.face_count
    ) {
      throw new Error('The server returned an unexpected analysis result.');
    }

    for (const face of data.faces) {
      if (
        !face.bounding_box ||
        !Number.isFinite(face.bounding_box.x) ||
        !Number.isFinite(face.bounding_box.y) ||
        !Number.isFinite(face.bounding_box.width) ||
        !Number.isFinite(face.bounding_box.height) ||
        face.bounding_box.width <= 0 ||
        face.bounding_box.height <= 0 ||
        face.bounding_box.x < 0 ||
        face.bounding_box.y < 0 ||
        face.bounding_box.x + face.bounding_box.width > data.image.width ||
        face.bounding_box.y + face.bounding_box.height > data.image.height ||
        !EMOTION_ORDER.includes(face.emotion) ||
        !Number.isFinite(face.confidence) ||
        face.confidence < 0 ||
        face.confidence > 1 ||
        !face.scores ||
        EMOTION_ORDER.some((label) =>
          !Number.isFinite(face.scores[label]) ||
          face.scores[label] < 0 ||
          face.scores[label] > 1
        )
      ) {
        throw new Error('The server returned an incomplete prediction.');
      }
    }
    return data;
  }

  function friendlyErrorMessage(error) {
    switch (error.code) {
      case 'invalid_image':
        return 'This image could not be decoded. Choose a valid JPG or PNG.';
      case 'image_too_large':
        return 'The image exceeds the supported dimensions. Choose a smaller image.';
      case 'request_too_large':
        return 'The prepared image is too large to send. Choose a smaller image.';
      case 'analysis_failed':
        return 'Analysis could not be completed. Please try again.';
      case 'network_error':
        return error.message;
      default:
        return error.message || 'Something went wrong. Please try again.';
    }
  }

  async function analyzeSelectedImage() {
    if (!state.selectedFile || !state.previewImage || state.mode !== 'image') {
      setImageStatus('Choose a valid image before starting analysis.', 'is-error');
      return;
    }

    cancelImageRequest();
    const generation = state.imageRequestGeneration;
    const controller = new AbortController();
    state.imageRequest = controller;
    setImageBusy(true);
    setImageStatus('Preparing image…');
    clearResults('Preparing image for analysis…', 'Analyzing', 'is-running');

    try {
      const payload = await prepareImagePayload(state.selectedFile, state.previewImage);
      if (generation !== state.imageRequestGeneration) return;
      setImageStatus('Analyzing facial regions…');
      ui.resultStatusMessage.textContent = 'Detecting faces and calculating expression scores…';
      const data = await postAnalysis(payload.dataUrl, controller.signal);
      if (generation !== state.imageRequestGeneration) return;
      if (data.status === 'no_face_detected') {
        showNoFaceResult('image');
        setImageStatus('No face was detected. Try a clearer, front-facing image.', 'is-error');
      } else {
        renderAnalysis(data, 'image');
        setImageStatus(
          payload.resized
            ? `Analysis complete. A resized copy (${payload.width} × ${payload.height} px) was sent.`
            : 'Analysis complete.',
          'is-success'
        );
      }
    } catch (error) {
      if (error.name === 'AbortError' || generation !== state.imageRequestGeneration) return;
      const message = friendlyErrorMessage(error);
      showAnalysisError(message);
      setImageStatus(message, 'is-error');
    } finally {
      if (generation === state.imageRequestGeneration) {
        state.imageRequest = null;
        setImageBusy(false);
      }
    }
  }

  function showAnalysisError(message) {
    showEmptyResult(
      'Analysis could not be completed',
      'Check the image and connection, then try again.',
      'Error',
      'is-error',
      message
    );
  }

  function showNoFaceResult(source) {
    resetWebcamRecommendations();
    showEmptyResult(
      'No face detected',
      'Try a clearer, front-facing image with the face visible.',
      'No face',
      'is-warning',
      'No face was found. Previous predictions and boxes have been cleared.'
    );
    if (source === 'webcam') {
      setCameraStatus('Camera active. No face detected in the most recently analyzed frame.');
    }
    if (window.WellnessSpace) {
      window.WellnessSpace.updatePrediction({ status: 'no_face' });
    }
  }

  function renderAnalysis(data, source) {
    state.latestResult = {
      faces: data.faces,
      dimensions: data.image,
      confidenceThreshold: data.confidence_threshold,
      source
    };
    if (source === 'image') state.selectedFaceIndex = 0;
    else state.selectedFaceIndex = Math.min(state.selectedFaceIndex, data.faces.length - 1);

    ui.resultsEmpty.hidden = true;
    ui.resultsContent.hidden = false;
    ui.faceCountText.textContent = `${data.face_count} ${data.face_count === 1 ? 'face' : 'faces'} detected`;
    ui.resultStatusMessage.textContent =
      source === 'webcam'
        ? 'Results and boxes are from the most recently analyzed camera frame.'
        : 'Analysis complete. Model confidence is not a measure of accuracy.';
    setResultBadge('Results');
    renderFaceSelector(data.faces.length);
    renderSelectedFace();
    if (source === 'image') {
      const face = data.faces[state.selectedFaceIndex];
      if (window.WellnessSpace) {
        window.WellnessSpace.updatePrediction({
          status: 'ok',
          source: 'image',
          face
        });
      }
    } else {
      const face = data.faces[state.selectedFaceIndex];
      processWebcamRecommendations(face);
    }
    redrawOverlay();
  }

  function renderFaceSelector(faceCount) {
    if (faceCount <= 1) {
      ui.faceSelector.hidden = true;
      ui.faceSelector.replaceChildren();
      return;
    }

    if (ui.faceSelector.children.length !== faceCount) {
      ui.faceSelector.replaceChildren();
      for (let index = 0; index < faceCount; index += 1) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'face-option';
        button.textContent = `Face ${index + 1}`;
        button.setAttribute('aria-label', `Show results for Face ${index + 1}`);
        button.addEventListener('click', () => {
          state.selectedFaceIndex = index;
          renderSelectedFace();
          if (state.latestResult && state.latestResult.source === 'image' && window.WellnessSpace) {
            window.WellnessSpace.updatePrediction({
              status: 'ok',
              source: 'image',
              face: state.latestResult.faces[index]
            });
          }
          redrawOverlay();
        });
        ui.faceSelector.append(button);
      }
    }
    [...ui.faceSelector.children].forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === state.selectedFaceIndex));
    });
    ui.faceSelector.hidden = false;
  }

  function renderSelectedFace() {
    if (!state.latestResult) return;
    const face = state.latestResult.faces[state.selectedFaceIndex];
    if (!face) return;

    ui.expressionName.textContent = face.emotion;
    ui.confidenceValue.textContent = `${(face.confidence * 100).toFixed(1)}%`;
    ui.lowConfidenceNotice.hidden = !face.low_confidence;
    if (face.low_confidence) {
      const threshold = state.latestResult.confidenceThreshold;
      const thresholdText = Number.isFinite(threshold)
        ? `${(threshold * 100).toFixed(0)}%`
        : 'configured';
      ui.lowConfidenceText.textContent =
        `This score is below the ${thresholdText} heuristic threshold. Try a clearer, front-facing image.`;
      setResultBadge('Low confidence', 'is-warning');
      ui.resultStatusMessage.textContent =
        'Treat this expression as uncertain. Consider a clearer, front-facing image.';
    } else {
      setResultBadge('Results');
    }

    [...ui.faceSelector.children].forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === state.selectedFaceIndex));
    });

    const highestScore = Math.max(...EMOTION_ORDER.map((label) => face.scores[label]));
    const rows = EMOTION_ORDER.map((label) => {
      const score = face.scores[label];
      const percentage = score * 100;
      const item = document.createElement('li');
      item.className = `score-row${score === highestScore ? ' is-top' : ''}`;
      item.setAttribute('aria-label', `${label}: ${percentage.toFixed(1)} percent`);

      const name = document.createElement('span');
      name.textContent = label;
      const track = document.createElement('span');
      track.className = 'score-track';
      track.setAttribute('role', 'meter');
      track.setAttribute('aria-label', `${label} model score`);
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', '100');
      track.setAttribute('aria-valuenow', percentage.toFixed(1));
      const fill = document.createElement('span');
      fill.className = 'score-fill';
      fill.style.width = `${Math.max(0, Math.min(100, percentage))}%`;
      track.append(fill);
      const value = document.createElement('span');
      value.className = 'score-value';
      value.textContent = `${percentage.toFixed(1)}%`;
      item.append(name, track, value);
      return item;
    });
    ui.scoreDistribution.replaceChildren(...rows);
  }

  function redrawOverlay() {
    if (!state.latestResult) {
      clearOverlayCanvases();
      return;
    }
    const { faces, dimensions, source } = state.latestResult;
    if (source === 'image') {
      drawFaceOverlay(ui.imageOverlay, ui.imageVisualFrame, dimensions, faces);
      clearCanvas(ui.webcamOverlay);
    } else {
      drawFaceOverlay(ui.webcamOverlay, ui.webcamVideo, dimensions, faces);
      clearCanvas(ui.imageOverlay);
    }
  }

  function drawFaceOverlay(canvas, frame, dimensions, faces) {
    const bounds = frame.getBoundingClientRect();
    if (!bounds.width || !bounds.height) {
      clearCanvas(canvas);
      return;
    }

    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(bounds.height * pixelRatio);
    const context = canvas.getContext('2d');
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, bounds.width, bounds.height);
    const scaleX = bounds.width / dimensions.width;
    const scaleY = bounds.height / dimensions.height;

    faces.forEach((face, index) => {
      const box = face.bounding_box;
      const x = box.x * scaleX;
      const y = box.y * scaleY;
      const width = box.width * scaleX;
      const height = box.height * scaleY;
      const selected = index === state.selectedFaceIndex;
      const color = selected ? '#f0a12a' : '#4773ed';
      context.save();
      context.strokeStyle = color;
      context.lineWidth = selected ? 3 : 2;
      context.setLineDash(selected ? [] : [6, 4]);
      context.strokeRect(x, y, width, height);
      context.setLineDash([]);

      const label = `Face ${index + 1} · ${face.emotion} ${(face.confidence * 100).toFixed(0)}%`;
      context.font = '600 11px "Segoe UI", Arial, sans-serif';
      const labelWidth = Math.min(bounds.width, context.measureText(label).width + 12);
      const labelX = Math.max(0, Math.min(x, bounds.width - labelWidth));
      const labelY = y >= 23 ? y - 22 : Math.min(bounds.height - 21, y + 2);
      context.fillStyle = color;
      context.fillRect(labelX, labelY, labelWidth, 20);
      context.fillStyle = '#ffffff';
      context.textBaseline = 'middle';
      context.fillText(label, labelX + 6, labelY + 10, labelWidth - 10);
      context.restore();
    });
  }

  function updateCameraVisualState() {
    const active = state.cameraStatus === 'active';
    ui.webcamPlaceholder.hidden = active;
    ui.webcamStage.hidden = !active;
    updateCameraControls();
  }

  function isSecureCameraContext() {
    const localHosts = ['localhost', '127.0.0.1', '::1'];
    return window.isSecureContext || localHosts.includes(window.location.hostname);
  }

  function cameraErrorMessage(error) {
    if (error && error.code === 'camera_timeout') {
      return 'Camera initialization timed out. Check that the camera is connected and try again.';
    }
    switch (error && error.name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return 'Camera permission was denied. Allow camera access in your browser settings and try again.';
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return 'No camera was found. Connect a camera and try again.';
      case 'NotReadableError':
      case 'TrackStartError':
        return 'The camera is unavailable or already in use by another application.';
      case 'OverconstrainedError':
        return 'This camera cannot meet the requested video settings.';
      case 'SecurityError':
        return 'Camera access is blocked by this browser context. Use localhost or HTTPS.';
      default:
        return 'Could not start the camera. Check browser permissions and camera availability.';
    }
  }

  function waitForVideoReady(video, timeoutMs = 12000) {
    return new Promise((resolve, reject) => {
      let timeoutId;
      const cleanup = () => {
        window.clearTimeout(timeoutId);
        video.removeEventListener('loadedmetadata', checkReady);
        video.removeEventListener('resize', checkReady);
        video.removeEventListener('error', onError);
      };
      const checkReady = () => {
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          cleanup();
          resolve();
        }
      };
      const onError = () => {
        cleanup();
        reject(new Error('The camera video could not be initialized.'));
      };
      timeoutId = window.setTimeout(() => {
        cleanup();
        const error = new Error('Camera initialization timed out.');
        error.code = 'camera_timeout';
        reject(error);
      }, timeoutMs);
      video.addEventListener('loadedmetadata', checkReady);
      video.addEventListener('resize', checkReady);
      video.addEventListener('error', onError);
      checkReady();
    });
  }

  async function startCamera() {
    if (state.mode !== 'webcam' || state.cameraStatus === 'starting' || state.cameraStatus === 'active') return;
    if (!isSecureCameraContext()) {
      state.cameraStatus = 'error';
      setCameraStatus('Camera access requires localhost or a secure HTTPS page.');
      updateCameraVisualState();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      state.cameraStatus = 'error';
      setCameraStatus('This browser does not support camera access.');
      updateCameraVisualState();
      return;
    }

    const generation = ++state.cameraGeneration;
    state.cameraStatus = 'starting';
    setCameraStatus('Requesting camera access…');
    updateCameraVisualState();
    clearResults('Waiting for camera initialization…', 'Starting');

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'user' },
          width: { ideal: 640 },
          height: { ideal: 480 }
        }
      });
      if (generation !== state.cameraGeneration || state.mode !== 'webcam') {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      state.webcamStream = stream;
      ui.webcamVideo.srcObject = stream;
      await waitForVideoReady(ui.webcamVideo);
      await ui.webcamVideo.play();
      if (
        generation !== state.cameraGeneration ||
        state.mode !== 'webcam'
      ) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      if (!ui.webcamVideo.videoWidth || !ui.webcamVideo.videoHeight) {
        throw new Error('Camera video dimensions became unavailable.');
      }

      stream.getVideoTracks().forEach((track) => {
        track.addEventListener('ended', () => {
          if (generation === state.cameraGeneration) {
            stopCamera('The camera connection ended. Start the camera again.');
          }
        }, { once: true });
      });
      state.cameraStatus = 'active';
      state.analysisStatus = 'idle';
      setCameraStatus(`Camera ready · ${ui.webcamVideo.videoWidth} × ${ui.webcamVideo.videoHeight}`);
      updateCameraVisualState();
      clearResults('Camera is active. Start analysis when ready.', 'Camera ready');
    } catch (error) {
      if (stream) stream.getTracks().forEach((track) => track.stop());
      if (generation !== state.cameraGeneration) return;
      state.webcamStream = null;
      ui.webcamVideo.srcObject = null;
      state.cameraStatus = 'error';
      setCameraStatus(cameraErrorMessage(error));
      updateCameraVisualState();
      setResultBadge('Camera unavailable', 'is-error');
      ui.resultStatusMessage.textContent = 'Camera could not be started.';
    }
  }

  function stopCamera(message = 'Camera stopped.') {
    state.cameraGeneration += 1;
    state.webcamGeneration += 1;
    resetWebcamRecommendations();
    stopWebcamTimer();
    if (state.webcamRequest) {
      state.webcamRequest.abort();
      state.webcamRequest = null;
    }
    if (state.webcamStream) {
      state.webcamStream.getTracks().forEach((track) => track.stop());
      state.webcamStream = null;
    }
    ui.webcamVideo.pause();
    ui.webcamVideo.srcObject = null;
    state.cameraStatus = 'idle';
    state.analysisStatus = 'idle';
    state.webcamFailures = 0;
    setCameraStatus(message);
    updateCameraVisualState();
    clearResults('Camera stopped. Start it again when you are ready.', 'Camera off');
  }

  function cameraIsLive() {
    return Boolean(
      state.webcamStream &&
      state.webcamStream.getVideoTracks().some((track) => track.readyState === 'live') &&
      ui.webcamVideo.videoWidth > 0 &&
      ui.webcamVideo.videoHeight > 0
    );
  }

  async function captureWebcamPayload() {
    const sourceWidth = ui.webcamVideo.videoWidth;
    const sourceHeight = ui.webcamVideo.videoHeight;
    if (!cameraIsLive() || !sourceWidth || !sourceHeight) {
      throw new Error('The camera frame is not ready.');
    }
    return encodeCanvasSource(ui.webcamVideo, sourceWidth, sourceHeight);
  }

  function analysisGenerationIsCurrent(generation) {
    return (
      generation === state.webcamGeneration &&
      state.mode === 'webcam' &&
      state.cameraStatus === 'active' &&
      state.analysisStatus === 'running'
    );
  }

  function scheduleWebcamCycle(generation, delay = MAX_ANALYSIS_INTERVAL_MS) {
    if (!analysisGenerationIsCurrent(generation) || state.webcamTimer !== null) return;
    state.webcamTimer = window.setTimeout(() => {
      state.webcamTimer = null;
      runWebcamCycle(generation);
    }, delay);
  }

  async function runWebcamCycle(generation) {
    if (!analysisGenerationIsCurrent(generation) || state.webcamCycleActive) return;
    if (!cameraIsLive()) {
      stopCamera('The camera is no longer active. Start it again.');
      return;
    }

    state.webcamCycleActive = true;
    const cycleStartedAt = performance.now();
    const controller = new AbortController();
    state.webcamRequest = controller;
    setResultBadge('Analyzing', 'is-running');
    ui.resultStatusMessage.textContent = 'Analyzing the most recent camera frame…';

    try {
      const payload = await captureWebcamPayload();
      if (!analysisGenerationIsCurrent(generation)) return;
      const data = await postAnalysis(payload.dataUrl, controller.signal);
      if (!analysisGenerationIsCurrent(generation)) return;

      state.webcamFailures = 0;
      if (data.status === 'no_face_detected') {
        showNoFaceResult('webcam');
      } else {
        renderAnalysis(data, 'webcam');
        setCameraStatus('Camera active · latest frame analyzed');
      }
    } catch (error) {
      if (!analysisGenerationIsCurrent(generation) || error.name === 'AbortError') return;
      const message = friendlyErrorMessage(error);
      state.webcamFailures += 1;
      showAnalysisError(message);
      if (state.webcamFailures >= WEBCAM_ERROR_LIMIT) {
        state.analysisStatus = 'paused';
        state.webcamGeneration += 1;
        setResultBadge('Paused', 'is-warning');
        setCameraStatus(`Analysis paused after repeated errors. ${message}`);
        updateCameraControls();
      } else {
        setCameraStatus(`Analysis request failed. One retry will be attempted after a short pause. ${message}`);
      }
    } finally {
      if (state.webcamRequest === controller) state.webcamRequest = null;
      state.webcamCycleActive = false;
      if (state.analysisStatus === 'running' && state.cameraStatus === 'active') {
        const currentGeneration = state.webcamGeneration;
        if (currentGeneration === generation) {
          const elapsed = performance.now() - cycleStartedAt;
          scheduleWebcamCycle(
            generation,
            Math.max(0, MAX_ANALYSIS_INTERVAL_MS - elapsed)
          );
        }
        else runWebcamCycle(currentGeneration);
      }
    }
  }

  function startAnalysis() {
    if (state.mode !== 'webcam' || state.cameraStatus !== 'active') return;
    if (state.analysisStatus === 'running') return;
    stopWebcamTimer();
    resetWebcamRecommendations();
    state.webcamGeneration += 1;
    state.webcamFailures = 0;
    state.analysisStatus = 'running';
    updateCameraControls();
    setCameraStatus('Analysis running · updating after each completed request');
    setResultBadge('Analyzing', 'is-running');
    ui.resultStatusMessage.textContent = 'Analyzing the most recent camera frame…';
    runWebcamCycle(state.webcamGeneration);
  }

  function pauseAnalysis() {
    if (state.analysisStatus !== 'running') return;
    state.analysisStatus = 'paused';
    state.webcamGeneration += 1;
    stopWebcamTimer();
    if (state.webcamRequest) state.webcamRequest.abort();
    updateCameraControls();
    setCameraStatus('Analysis paused. The camera preview remains active.');
    setResultBadge('Paused', 'is-warning');
    ui.resultStatusMessage.textContent = state.latestResult
      ? 'Analysis paused. The displayed prediction is from the last analyzed frame.'
      : 'Analysis paused. Resume when you are ready.';
  }

  function resumeAnalysis() {
    if (state.analysisStatus !== 'paused' || !cameraIsLive()) {
      if (state.analysisStatus === 'paused') {
        setCameraStatus('The camera is no longer active. Stop and start the camera again.');
      }
      return;
    }
    startAnalysis();
  }

  function clearSelectedImage() {
    state.imageSelectionGeneration += 1;
    cancelImageRequest();
    resetPreview();
    setImageStatus('Choose a JPG or PNG to get started.');
    clearResults('Choose an image or start a camera session to see results.', 'Ready');
  }

  ui.imageModeTab.addEventListener('click', () => updateMode('image'));
  ui.webcamModeTab.addEventListener('click', () => updateMode('webcam'));
  [ui.imageModeTab, ui.webcamModeTab].forEach((tab, index, tabs) => {
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : (index + tabs.length - 1) % tabs.length;
      tabs[next].focus();
      tabs[next].click();
    });
  });

  ui.uploadImageButton.addEventListener('click', () => ui.imageInput.click());
  ui.changeImageButton.addEventListener('click', () => ui.imageInput.click());
  ui.imageInput.addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) handleImageFile(file);
  });
  ui.clearImageButton.addEventListener('click', clearSelectedImage);
  ui.analyzeImageButton.addEventListener('click', analyzeSelectedImage);

  ui.imageDropZone.addEventListener('click', (event) => {
    if (event.target.closest('button')) return;
    ui.imageInput.click();
  });
  ui.imageDropZone.addEventListener('keydown', (event) => {
    if (event.target !== ui.imageDropZone || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    ui.imageInput.click();
  });
  ['dragenter', 'dragover'].forEach((eventName) => {
    ui.imageDropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      ui.imageDropZone.classList.add('is-dragging');
    });
  });
  ['dragleave', 'drop'].forEach((eventName) => {
    ui.imageDropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      ui.imageDropZone.classList.remove('is-dragging');
    });
  });
  ui.imageDropZone.addEventListener('drop', (event) => {
    const [file] = event.dataTransfer.files;
    if (file) handleImageFile(file);
  });
  ui.imageDropZone.tabIndex = 0;

  ui.startCameraButton.addEventListener('click', startCamera);
  ui.startAnalysisButton.addEventListener('click', startAnalysis);
  ui.pauseAnalysisButton.addEventListener('click', pauseAnalysis);
  ui.resumeAnalysisButton.addEventListener('click', resumeAnalysis);
  ui.stopCameraButton.addEventListener('click', () => stopCamera());

  if ('ResizeObserver' in window) {
    const overlayObserver = new ResizeObserver(redrawOverlay);
    overlayObserver.observe(ui.imageVisualFrame);
    overlayObserver.observe(ui.webcamVideo);
  } else {
    window.addEventListener('resize', redrawOverlay);
  }

  window.addEventListener('beforeunload', () => {
    cancelImageRequest();
    stopCamera('Camera stopped.');
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
  });

  updateCameraControls();
  setCameraStatus('Camera is off.');
  if (window.WellnessSpace) window.WellnessSpace.init();
})();

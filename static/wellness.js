(() => {
  'use strict';

  const ACTIVITIES = [
    { id: 'child-pose', title: 'Balasana — Child’s Pose', category: 'Yoga and Stretching', icon: 'pose', tutorial: 'https://www.youtube.com/results?search_query=Yoga+With+Adriene+beginner+Balasana+Child%27s+Pose', description: 'A comfortable resting pose with optional modifications.', duration: '30–60 seconds', precautions: 'Do not kneel if uncomfortable. Use a chair or rest while seated instead.', steps: ['From a safe position, lower gradually onto the knees or use a chair.', 'Rest the torso on cushions or thighs and turn the head naturally.', 'Breathe normally and stop before discomfort.'] },
    { id: 'gentle-breathing', title: 'Gentle breathing', category: 'Breathing', icon: 'breath', tutorial: 'https://www.youtube.com/results?search_query=UCLA+Mindful+guided+breathing+exercise', description: 'Slow, comfortable breathing with a simple visual guide.', duration: '1–5 minutes', precautions: 'Stop if you feel dizzy or short of breath. Use a natural, comfortable pace.', steps: ['Sit comfortably and relax your shoulders.', 'Inhale gently for approximately four seconds.', 'Exhale gently for approximately six seconds.', 'Repeat within a comfortable range.'], breathing: true },
    { id: 'mindful-walking', title: 'Mindful walking', category: 'Everyday Self-Care', icon: 'walking', tutorial: 'https://www.youtube.com/results?search_query=UCLA+Mindful+walking+meditation', description: 'Notice each step and the surrounding environment.', duration: '5–10 minutes', precautions: 'Choose a safe route and stop if walking is uncomfortable.', steps: ['Choose a familiar route.', 'Walk at an easy pace.', 'Notice each step, sound and sight.', 'End with a slower, relaxed minute.'] },
    { id: 'reflective-journaling', title: 'Reflective journaling', category: 'Mindfulness', icon: 'journal', description: 'Use a few optional prompts for quiet reflection.', duration: '5–10 minutes', precautions: 'Only write what feels comfortable. Entries are not saved or sent.', steps: ['Choose one manageable prompt.', 'Write privately without judging yourself.', 'Stop when you have a clear small next step.'], journal: true },
    { id: 'music-listening', title: 'Enjoyable or calming music', category: 'Everyday Self-Care', icon: 'music', description: 'Listen to music that feels pleasant or calming.', duration: '5–15 minutes', precautions: 'Keep volume at a comfortable level and avoid distraction while driving or working near hazards.', steps: ['Choose a safe, comfortable place.', 'Select a song or playlist you enjoy.', 'Listen at a low or moderate volume.', 'Pause or change the music if it does not feel helpful.'] },
    { id: 'trusted-contact', title: 'Connect with someone trusted', category: 'Everyday Self-Care', icon: 'connection', description: 'Consider a brief connection with a trusted person.', duration: 'As needed', precautions: 'Choose a person and setting that feel safe.', steps: ['Choose someone you trust.', 'Send a simple, low-pressure message.', 'Share only what feels comfortable.'] },
    { id: 'manageable-break', title: 'Take a short break', category: 'Everyday Self-Care', icon: 'pause', description: 'Pause briefly and reduce immediate demands.', duration: '2–10 minutes', precautions: 'Use a safe place and resume tasks only when comfortable.', steps: ['Pause the demanding activity.', 'Look away from the immediate task.', 'Have water if appropriate.', 'Choose one small next action.'] },
    { id: 'shoulder-relaxation', title: 'Seated shoulder relaxation', category: 'Yoga and Stretching', icon: 'stretch', description: 'Release unnecessary tension with slow, small movements.', duration: '3–5 minutes', precautions: 'Keep movements comfortable. Stop if pain or dizziness occurs.', steps: ['Sit or stand comfortably.', 'Slowly roll the shoulders backward and forward.', 'Let the jaw and chin relax.', 'Rest for a few natural breaths.'] },
    { id: 'cat-cow', title: 'Gentle Cat–Cow stretch', category: 'Yoga and Stretching', icon: 'spine', tutorial: 'https://www.youtube.com/results?search_query=Yoga+With+Adriene+Cat+Cow+stretch+beginner', description: 'A gentle tabletop or seated spinal movement.', duration: '5–8 repetitions', precautions: 'Use a chair alternative if kneeling or wrists are uncomfortable.', steps: ['Settle onto hands and knees or remain seated.', 'With an easy inhale, gently lift the chest.', 'With an easy exhale, gently round the back.', 'Move slowly for five to eight comfortable repetitions.'] },
    { id: 'sensory-grounding', title: '5-4-3-2-1 sensory grounding', category: 'Mindfulness', icon: 'senses', tutorial: 'https://www.youtube.com/results?search_query=NHS+5-4-3-2-1+grounding+exercise', description: 'Move through the senses at your own pace.', duration: '3–5 minutes', precautions: 'Skip or adapt any step that is inaccessible or uncomfortable.', steps: ['Notice five things you can see.', 'Notice four things you can feel or touch.', 'Notice three things you can hear.', 'Notice two things you can smell.', 'Notice one thing you can taste.'], grounding: true },
    { id: 'grounded-mindfulness', title: 'Guided mindfulness', category: 'Mindfulness', icon: 'mindfulness', tutorial: 'https://www.youtube.com/results?search_query=UCLA+Mindful+guided+mindfulness+meditation+beginner', description: 'Rest attention on breathing and surroundings.', duration: '1–5 minutes', precautions: 'Keep breathing natural and stop if the exercise becomes uncomfortable.', steps: ['Sit comfortably and notice your surroundings.', 'Let attention rest on natural breathing.', 'When attention wanders, gently return to the present.'] },
    { id: 'seated-rest', title: 'Relaxed seated rest', category: 'Yoga and Stretching', icon: 'chair', description: 'A short, low-effort seated relaxation.', duration: '2–5 minutes', precautions: 'Sit safely and stop if you feel dizzy or uncomfortable.', steps: ['Sit with your back supported and feet grounded.', 'Lower the shoulders and loosen the jaw.', 'Breathe naturally for a short period.'] },
    { id: 'comfortable-stretch', title: 'Comfortable seated stretching', category: 'Yoga and Stretching', icon: 'stretch', tutorial: 'https://www.youtube.com/results?search_query=NHS+seated+stretching+exercises+beginner', description: 'A gentle seated stretch for everyday tension.', duration: '3–5 minutes', precautions: 'Do not force or bounce through movements.', steps: ['Sit upright with feet supported.', 'Relax the shoulders away from the ears.', 'Stretch only within a comfortable range.', 'Return to a natural seated position.'] },
    { id: 'gratitude', title: 'Gratitude journaling', category: 'Mindfulness', icon: 'gratitude', description: 'Note one or two things that felt meaningful today.', duration: '3–5 minutes', precautions: 'This is optional and not a way to dismiss difficult feelings.', steps: ['Choose a quiet moment.', 'Write about something appreciated today.', 'Write about one small action that supports wellbeing.'], journal: true },
    { id: 'enjoyable-activity', title: 'Enjoyable physical activity', category: 'Everyday Self-Care', icon: 'movement', description: 'Choose movement that is pleasant and appropriate for you.', duration: '10–20 minutes', precautions: 'Adapt intensity to your ability and stop for pain or dizziness.', steps: ['Choose a favorite safe form of movement.', 'Start at an easy pace.', 'Pause to notice how you feel.', 'Finish without pressure to do more.'] },
    { id: 'daily-routines', title: 'Maintain positive daily routines', category: 'Everyday Self-Care', icon: 'routine', description: 'Support steady meals, sleep, hydration and small goals.', duration: 'Everyday', precautions: 'Adapt routines to your circumstances and health needs.', steps: ['Choose one supportive routine to keep.', 'Use a realistic, small step.', 'Schedule it at a manageable time.', 'Review it again tomorrow.'] },
    { id: 'mindful-pause', title: 'Mindful pause', category: 'Mindfulness', icon: 'mindfulness', description: 'Take a brief pause before reacting or moving onward.', duration: '1–3 minutes', precautions: 'Keep the pause comfortable and do not suppress strong reactions.', steps: ['Pause briefly and notice your surroundings.', 'Take one normal breath.', 'Name what happened without judgment.', 'Choose one deliberate next step.'] }
  ];

  const EXPRESSION_MAP = {
    Sad: { ids: ['child-pose', 'gentle-breathing', 'mindful-walking', 'reflective-journaling', 'music-listening', 'trusted-contact'], heading: 'A gentle moment of support', summary: 'The model detected a facial expression classified as Sad. If you are feeling low, you may find these gentle activities helpful.' },
    Angry: { ids: ['gentle-breathing', 'shoulder-relaxation', 'cat-cow', 'mindful-walking', 'manageable-break', 'reflective-journaling'], heading: 'Pause and decompress', summary: 'If you are feeling frustrated or tense, consider taking a short break and trying one of these relaxation activities.' },
    Fear: { ids: ['sensory-grounding', 'gentle-breathing', 'grounded-mindfulness', 'seated-rest', 'mindful-walking'], heading: 'Comfort and grounding', summary: 'The model detected a facial expression classified as Fear. These optional grounding and relaxation activities may feel helpful; this is not a determination of anxiety.' },
    Disgust: { ids: ['grounded-mindfulness', 'comfortable-stretch', 'gentle-breathing', 'manageable-break'], heading: 'A short reset', summary: 'The model detected a facial expression classified as Disgust. These brief activities may help you pause and reset.' },
    Happy: { ids: ['gratitude', 'enjoyable-activity', 'mindful-walking', 'daily-routines'], heading: 'Support a positive moment', summary: 'The model detected a facial expression classified as Happy. These activities can support positive routines and everyday wellbeing.' },
    Neutral: { ids: ['grounded-mindfulness', 'comfortable-stretch', 'manageable-break', 'gentle-breathing', 'daily-routines'], heading: 'Everyday wellness', summary: 'The model detected a facial expression classified as Neutral. Neutral does not indicate sadness or distress; choose any activity that feels useful.' },
    Surprise: { ids: ['sensory-grounding', 'gentle-breathing', 'mindful-pause', 'seated-rest'], heading: 'Brief grounding', summary: 'The model detected a facial expression classified as Surprise. These brief grounding and relaxation activities are optional.' }
  };

  const GENERAL_IDS = ['gentle-breathing', 'grounded-mindfulness', 'manageable-break', 'daily-routines'];
  const ICON_PATHS = {
    pose: 'M12 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4M7 11l5-3 5 3M12 8v7M6 16l6-3 6 3M4 20c2.5-2 5.2-2 8 0 2.8-2 5.5-2 8 0',
    breath: 'M3 8h9c3 0 3-4 0-4M3 12h15c4 0 4 5 0 5M3 16h6',
    walking: 'M14 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4M12 7l-3 5 3 2-1 6M12 9l4 3 2 4M7 15l-3 4M19 18l2 2',
    journal: 'M5 3h11l3 3v15H5zM16 3v4h4M8 11h8M8 15h8M8 18h5',
    music: 'M10 18V5l10-2v13M10 8l10-2M7 21a3 2 0 1 0 0-4 3 2 0 0 0 0 4M17 19a3 2 0 1 0 0-4 3 2 0 0 0 0 4',
    connection: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20v-1a6 6 0 0 1 12 0v1zM16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1',
    pause: 'M7 5v14M17 5v14',
    stretch: 'M12 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4M12 7v6M12 9 5 7M12 9l7-2M12 13l-5 7M12 13l5 7',
    spine: 'M5 7c4-5 10-5 14 0M5 17c4 5 10 5 14 0M6 8l12 8M18 8 6 16',
    senses: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
    mindfulness: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12h8M12 8v8',
    chair: 'M7 12V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v7M5 12h14v4H5zM7 16v5M17 16v5',
    gratitude: 'M12 20S3 15 3 9a4 4 0 0 1 7-3l2 2 2-2a4 4 0 0 1 7 3c0 6-9 11-9 11M7 12h3l2-3 2 6 2-3h2',
    movement: 'M15 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4M12 7l-3 5 4 2 2 6M12 8l5 2 3 4M9 12l-5 1M9 12l-3 7',
    routine: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 18h2'
  };
  const state = { expression: null, lowConfidence: false, source: null, category: 'all', showAll: false, breathingTimer: null, breathingRemaining: 120, breathingPhaseRemaining: 4, breathingRunning: false, breathingPaused: false, groundingIndex: 0, activeActivity: null, modalOpener: null };
  const el = {};

  function cacheElements() {
    ['recommendationHeading', 'recommendationSummary', 'activityFilters', 'activityGrid', 'activityEmpty', 'showAllActivities', 'activityModal', 'closeActivityModal', 'activityModalTitle', 'activityModalCategory', 'activityModalPurpose', 'activityModalSteps', 'activityModalPrecautions', 'activityModalTutorial', 'modalBackButton', 'breathingExercise', 'breathingDuration', 'naturalBreathing', 'breathingCircle', 'breathingPhase', 'breathingCountdown', 'breathingStart', 'breathingPause', 'breathingResume', 'breathingReset', 'groundingExercise', 'groundingStepText', 'groundingSkip', 'groundingNext', 'journalExercise', 'journalEntry', 'openWellnessFromPrediction', 'wellnessInvitation', 'wellnessInvitationText', 'wellnessSpace'].forEach((id) => { el[id] = document.getElementById(id); });
  }

  function clear() {
    state.expression = null;
    state.lowConfidence = false;
    state.category = 'all';
    state.showAll = false;
    el.wellnessSpace.hidden = true;
    el.activityGrid.replaceChildren();
    el.activityEmpty.hidden = true;
    updateCategoryFilters([]);
  }

  function getRecommendations() {
    if (state.lowConfidence) return GENERAL_IDS.map((id) => ACTIVITIES.find((activity) => activity.id === id));
    const mapping = EXPRESSION_MAP[state.expression];
    return mapping ? mapping.ids.map((id) => ACTIVITIES.find((activity) => activity.id === id)).filter(Boolean) : [];
  }

  function renderRecommendations() {
    const allRecommended = getRecommendations();
    updateCategoryFilters(allRecommended);
    const recommended = allRecommended.filter((activity) => state.category === 'all' || activity.category === state.category);
    const initialCount = state.showAll ? recommended.length : Math.min(4, recommended.length);
    el.activityGrid.replaceChildren(...recommended.slice(0, initialCount).map(createActivityCard));
    el.showAllActivities.hidden = recommended.length <= 4 || state.showAll;
    el.activityEmpty.hidden = recommended.length > 0;
  }

  function updateCategoryFilters(recommended) {
    const available = new Set(recommended.map((activity) => activity.category));
    if (state.category !== 'all' && !available.has(state.category)) state.category = 'all';
    el.activityFilters.querySelectorAll('.filter-button').forEach((button) => {
      const category = button.dataset.category;
      button.hidden = category !== 'all' && !available.has(category);
      const active = category === state.category;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function actionLabel(activity) {
    if (activity.breathing || activity.grounding) return 'Start Exercise';
    if (activity.category === 'Yoga and Stretching') return 'View Instructions';
    return 'View Activity';
  }

  function createTutorialLink(activity, inDialog) {
    if (!activity.tutorial) return null;
    const link = document.createElement('a');
    link.className = inDialog ? 'button button-secondary tutorial-link' : 'tutorial-card-link';
    link.href = activity.tutorial;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Find Video Tutorial';
    link.setAttribute('aria-label', `Find video tutorial for ${activity.title}`);
    return link;
  }

  function createActivityCard(activity) {
    const article = document.createElement('article');
    article.className = 'activity-card';
    article.innerHTML = '<div class="activity-card-top"><span class="activity-icon" aria-hidden="true"></span><span class="activity-category"></span></div><h4></h4><p class="activity-duration"></p><p class="activity-description"></p>';
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', ICON_PATHS[activity.icon] || ICON_PATHS.mindfulness);
    icon.append(path);
    article.querySelector('.activity-icon').append(icon);
    article.querySelector('.activity-category').textContent = activity.category;
    article.querySelector('h4').textContent = activity.title;
    article.querySelector('.activity-duration').textContent = activity.duration;
    article.querySelector('.activity-description').textContent = activity.description;
    const actions = document.createElement('div');
    actions.className = 'activity-card-actions';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button button-secondary';
    button.textContent = actionLabel(activity);
    button.setAttribute('aria-label', `${actionLabel(activity)}: ${activity.title}`);
    button.addEventListener('click', (event) => openActivity(activity, event.currentTarget));
    actions.append(button);
    const tutorial = createTutorialLink(activity, false);
    if (tutorial) actions.append(tutorial);
    article.append(actions);
    return article;
  }

  function updatePrediction(detail) {
    if (!detail || detail.status !== 'ok') {
      clear();
      return;
    }
    const face = detail.face;
    if (!face || face.low_confidence) {
      state.expression = null;
      state.lowConfidence = true;
      state.source = detail.source || null;
      el.wellnessSpace.hidden = false;
      el.recommendationHeading.textContent = 'General wellness activities';
      el.recommendationSummary.textContent = 'The prediction is below the confidence threshold. These are general activities, not expression-specific recommendations.';
      state.showAll = false;
      renderRecommendations();
      return;
    }
    const mapping = EXPRESSION_MAP[face.emotion];
    if (!mapping) {
      clear();
      return;
    }
    state.expression = face.emotion;
    state.lowConfidence = false;
    state.source = detail.source || null;
    state.showAll = false;
    el.wellnessSpace.hidden = false;
    el.recommendationHeading.textContent = mapping.heading;
    el.recommendationSummary.textContent = mapping.summary;
    el.wellnessInvitationText.textContent = `Current recommendations are based on the detected expression: ${face.emotion}.`;
    el.wellnessInvitation.hidden = false;
    renderRecommendations();
  }

  function openActivity(activity, opener) {
    stopBreathing();
    state.activeActivity = activity;
    state.modalOpener = opener;
    el.activityModalTitle.textContent = activity.title;
    el.activityModalCategory.textContent = activity.category;
    el.activityModalPurpose.textContent = activity.description;
    el.activityModalSteps.replaceChildren(...activity.steps.map((step) => { const item = document.createElement('li'); item.textContent = step; return item; }));
    el.activityModalPrecautions.textContent = `Safety: ${activity.precautions}`;
    const tutorial = createTutorialLink(activity, true);
    el.activityModalTutorial.replaceChildren(...(tutorial ? [tutorial] : []));
    el.breathingExercise.hidden = !activity.breathing;
    el.groundingExercise.hidden = !activity.grounding;
    el.journalExercise.hidden = !activity.journal;
    if (activity.grounding) { state.groundingIndex = 0; renderGroundingStep(); }
    if (activity.breathing) resetBreathing();
    el.activityModal.hidden = false;
    document.body.classList.add('modal-open');
    el.closeActivityModal.focus();
  }

  function closeActivity() {
    if (el.activityModal.hidden) return;
    stopBreathing();
    el.activityModal.hidden = true;
    document.body.classList.remove('modal-open');
    if (state.modalOpener) state.modalOpener.focus();
    state.modalOpener = null;
  }

  function renderGroundingStep() {
    const steps = ['Notice five things you can see.', 'Notice four things you can feel or touch.', 'Notice three things you can hear.', 'Notice two things you can smell.', 'Notice one thing you can taste.'];
    if (state.groundingIndex >= steps.length) { el.groundingStepText.textContent = 'Grounding complete. Take one normal breath and notice how you feel now.'; el.groundingNext.textContent = 'Finish'; return; }
    el.groundingStepText.textContent = steps[state.groundingIndex];
    el.groundingNext.textContent = state.groundingIndex === steps.length - 1 ? 'Finish' : 'Next';
  }

  function formatDuration(seconds) { const safe = Math.max(0, Math.ceil(seconds)); return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`; }
  function resetBreathing() { stopBreathing(); state.breathingRemaining = Number(el.breathingDuration.value); state.breathingPhaseRemaining = 4; el.breathingPhase.textContent = 'Ready'; el.breathingCountdown.textContent = formatDuration(state.breathingRemaining); el.breathingCircle.classList.remove('is-inhaling', 'is-exhaling'); el.breathingStart.hidden = false; el.breathingPause.hidden = true; el.breathingResume.hidden = true; }
  function stopBreathing() { if (state.breathingTimer) window.clearInterval(state.breathingTimer); state.breathingTimer = null; state.breathingRunning = false; state.breathingPaused = false; if (el.breathingStart) { el.breathingStart.hidden = false; el.breathingPause.hidden = true; el.breathingResume.hidden = true; } }
  function updateBreathingPhase() { const natural = el.naturalBreathing.checked; if (natural) { el.breathingPhase.textContent = 'Breathe naturally'; el.breathingCircle.classList.remove('is-inhaling', 'is-exhaling'); state.breathingPhaseRemaining = 2; return; } if (!el.breathingCircle.classList.contains('is-inhaling')) { el.breathingPhase.textContent = 'Inhale'; el.breathingCircle.classList.remove('is-exhaling'); el.breathingCircle.classList.add('is-inhaling'); state.breathingPhaseRemaining = 4; } else { el.breathingPhase.textContent = 'Exhale'; el.breathingCircle.classList.remove('is-inhaling'); el.breathingCircle.classList.add('is-exhaling'); state.breathingPhaseRemaining = 6; } }
  function startBreathing() { if (state.breathingRunning) return; if (!state.breathingPaused) state.breathingRemaining = Number(el.breathingDuration.value); state.breathingRunning = true; state.breathingPaused = false; state.breathingEndAt = performance.now() + state.breathingRemaining * 1000; el.breathingStart.hidden = true; el.breathingPause.hidden = false; el.breathingResume.hidden = true; updateBreathingPhase(); state.breathingTimer = window.setInterval(() => { state.breathingRemaining = Math.max(0, (state.breathingEndAt - performance.now()) / 1000); state.breathingPhaseRemaining -= 0.1; el.breathingCountdown.textContent = formatDuration(state.breathingRemaining); if (state.breathingRemaining <= 0) completeBreathing(); else if (state.breathingPhaseRemaining <= 0) updateBreathingPhase(); }, 100); }
  function pauseBreathing() { if (!state.breathingRunning) return; state.breathingRemaining = Math.max(0, (state.breathingEndAt - performance.now()) / 1000); window.clearInterval(state.breathingTimer); state.breathingTimer = null; state.breathingRunning = false; state.breathingPaused = true; el.breathingPhase.textContent = 'Paused'; el.breathingPause.hidden = true; el.breathingResume.hidden = false; }
  function resumeBreathing() { if (!state.breathingPaused) return; state.breathingEndAt = performance.now() + state.breathingRemaining * 1000; state.breathingRunning = true; state.breathingPaused = false; el.breathingPause.hidden = false; el.breathingResume.hidden = true; state.breathingTimer = window.setInterval(() => { state.breathingRemaining = Math.max(0, (state.breathingEndAt - performance.now()) / 1000); state.breathingPhaseRemaining -= 0.1; el.breathingCountdown.textContent = formatDuration(state.breathingRemaining); if (state.breathingRemaining <= 0) completeBreathing(); else if (state.breathingPhaseRemaining <= 0) updateBreathingPhase(); }, 100); }
  function completeBreathing() { stopBreathing(); state.breathingRemaining = 0; el.breathingPhase.textContent = 'Complete'; el.breathingCountdown.textContent = '0:00'; el.breathingCircle.classList.remove('is-inhaling', 'is-exhaling'); el.breathingStart.hidden = false; }

  function bindEvents() {
    el.activityFilters.addEventListener('click', (event) => {
      const button = event.target.closest('[data-category]');
      if (!button) return;
      state.category = button.dataset.category; state.showAll = false;
      el.activityFilters.querySelectorAll('.filter-button').forEach((option) => { const active = option === button; option.classList.toggle('is-active', active); option.setAttribute('aria-pressed', String(active)); });
      renderRecommendations();
    });
    el.showAllActivities.addEventListener('click', () => { state.showAll = true; renderRecommendations(); });
    el.openWellnessFromPrediction.addEventListener('click', () => el.wellnessSpace.scrollIntoView({ behavior: 'smooth' }));
    el.closeActivityModal.addEventListener('click', closeActivity);
    el.modalBackButton.addEventListener('click', closeActivity);
    el.activityModal.addEventListener('click', (event) => { if (event.target.hasAttribute('data-modal-close')) closeActivity(); });
    document.addEventListener('keydown', (event) => { if (el.activityModal.hidden) return; if (event.key === 'Escape') closeActivity(); });
    el.breathingStart.addEventListener('click', startBreathing);
    el.breathingPause.addEventListener('click', pauseBreathing);
    el.breathingResume.addEventListener('click', resumeBreathing);
    el.breathingReset.addEventListener('click', resetBreathing);
    el.breathingDuration.addEventListener('change', resetBreathing);
    el.naturalBreathing.addEventListener('change', () => { if (state.breathingRunning) updateBreathingPhase(); });
    el.groundingSkip.addEventListener('click', () => { state.groundingIndex += 1; renderGroundingStep(); });
    el.groundingNext.addEventListener('click', () => { if (state.groundingIndex >= 5) closeActivity(); else { state.groundingIndex += 1; renderGroundingStep(); } });
  }

  function init() { if (!el.wellnessSpace) cacheElements(); bindEvents(); clear(); }
  window.WellnessSpace = { init, updatePrediction, clear };
})();

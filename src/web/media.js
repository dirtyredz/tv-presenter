// Video slides: try to play on entry, show a visible message when playback is refused or fails,
// OK toggles play/pause, and playback stops and releases when the slide or lesson is left.

function messageFor(video) {
  return video.parentNode.querySelector('.video-message');
}

function say(video, text) {
  var el = messageFor(video);
  el.textContent = text || '';
  el.hidden = !text;
}

function play(video) {
  say(video, '');
  var result;
  try {
    result = video.play();
  } catch (e) {
    say(video, 'Press OK to play the video.');
    return;
  }
  if (result && result.catch) {
    result.catch(function () {
      if (!video.error) say(video, 'Press OK to play the video.');
    });
  }
}

export function createVideoElement(src) {
  var wrap = document.createElement('div');
  wrap.className = 'video-wrap';
  var video = document.createElement('video');
  video.setAttribute('playsinline', '');
  video.preload = 'metadata';
  video.src = src;
  video.addEventListener('error', function () {
    say(video, "This video can't play here. Press Right to continue.");
  });
  video.addEventListener('ended', function () {
    say(video, 'Press OK to watch again, or Right to continue.');
  });
  var message = document.createElement('div');
  message.className = 'video-message';
  message.hidden = true;
  wrap.appendChild(video);
  wrap.appendChild(message);
  return wrap;
}

export function videoIn(slideEl) {
  return slideEl ? slideEl.querySelector('video') : null;
}

export function enterSlide(slideEl) {
  var video = videoIn(slideEl);
  if (video && !video.error) play(video);
}

export function leaveSlide(slideEl) {
  var video = videoIn(slideEl);
  if (video) video.pause();
}

export function toggle(slideEl) {
  var video = videoIn(slideEl);
  if (!video || video.error) return;
  if (video.paused || video.ended) play(video);
  else {
    video.pause();
    say(video, 'Paused. Press OK to keep watching.');
  }
}

// Stops every video under root and drops its source so the TV frees the decoder.
export function releaseAll(root) {
  var videos = root.querySelectorAll('video');
  for (var i = 0; i < videos.length; i++) {
    videos[i].pause();
    videos[i].removeAttribute('src');
    videos[i].load();
  }
}

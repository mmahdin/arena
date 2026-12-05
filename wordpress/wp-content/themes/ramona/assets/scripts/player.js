window.addEventListener('load', () => {
  var players = document.querySelectorAll('.js-audio-player');
  players.forEach(initPlayer);
});

function initPlayer(playerContainer) {
  const audio = playerContainer.querySelector('.js-audio');

  const playButton = playerContainer.querySelector('.js-play');
  const pauseButton = playerContainer.querySelector('.js-pause');
  const replayButton = playerContainer.querySelector('.js-replay');
  const forwardButton = playerContainer.querySelector('.js-forward');
  const playbackSpeedButton =
    playerContainer.querySelector('.js-playback-speed');
  const volumeButton = playerContainer.querySelector('.js-volume');
  const copyTimeButton = playerContainer.querySelector('.js-copy-time');

  const copyMsg = playerContainer.querySelector('.js-copy-msg');
  const playbackTime = playerContainer.querySelector('.js-playback-time');
  const jcurrentTime = playerContainer.querySelector('.js-current-time');
  const progressSliderBg = playerContainer.querySelector(
    '.js-progress-slider-background'
  );
  const progressSlider = playerContainer.querySelector('.js-progress-slider');
  const volumeSliderBg = playerContainer.querySelector(
    '.js-volume-slider-background'
  );
  const volumeSlider = playerContainer.querySelector('.js-volume-slider');

  let isProgressSliderDrag = false;
  let isVolumeSliderDrag = false;
  let previousVolume = 1.0;
  if (audio.readyState >= 2) {
    updatePlaybackTime(playbackTime, 0, audio.duration);
    updatePlaybackTime(jcurrentTime, audio.duration, audio.duration);
  } else {
    audio.addEventListener('loadedmetadata', () => {
      updatePlaybackTime(playbackTime, 0, audio.duration);
      updatePlaybackTime(jcurrentTime, audio.duration, audio.duration);
    });
  }
  audio.addEventListener('timeupdate', () => {
    if (!isProgressSliderDrag) {
      const fraction = audio.currentTime / audio.duration;
      updateSlider(progressSlider, fraction);
      updatePlaybackTime(playbackTime, audio.currentTime, audio.duration);
      updatePlaybackTime(jcurrentTime, audio.duration, audio.duration);
    }
  });
  audio.addEventListener('play', () => {
    playButton.style.display = 'none';
    pauseButton.style.display = '';
  });
  audio.addEventListener('pause', () => {
    playButton.style.display = '';
    pauseButton.style.display = 'none';
  });
  audio.addEventListener('ended', () => {
    audio.pause();
    playButton.style.display = '';
    pauseButton.style.display = 'none';
  });

  function toggleMute(audio, volumeSlider, volumeButton) {
    if (audio.muted) {
      audio.muted = false;
      updateVolumeButton(volumeButton, previousVolume);
      updateSlider(volumeSlider, previousVolume);
      updateVolume(audio, previousVolume);
    } else {
      audio.muted = true;
      updateVolumeButton(volumeButton, 0);
      updateSlider(volumeSlider, 0);
      updateVolume(audio, 0);
    }
  }

  function dragStart(event) {
    const target = event.target;
    switch (target) {
      case progressSliderBg:
        isProgressSliderDrag = true;
        break;
      case volumeSliderBg:
        isVolumeSliderDrag = true;
        break;
    }
  }

  function dragMove(event) {
    if (isProgressSliderDrag === true) {
      const fraction = getSliderFraction(event, progressSliderBg);
      updateSlider(progressSlider, fraction);
      updatePlaybackTime(
        playbackTime,
        fraction * audio.duration,
        audio.duration
      );
      playbackTime.classList.add('playback-time-highlight');
    } else if (isVolumeSliderDrag === true) {
      var fraction = getSliderFraction(event, volumeSliderBg);
      updateVolumeButton(volumeButton, fraction);
      updateSlider(volumeSlider, fraction);
      updateVolume(audio, fraction);
    }
  }

  function dragEnd(event) {
    if (isProgressSliderDrag === true) {
      isProgressSliderDrag = false;
      var fraction = getSliderFraction(event, progressSliderBg);
      updateSlider(progressSlider, fraction);
      seekPosition(audio, fraction);
      playbackTime.classList.remove('playback-time-highlight');
    } else if (isVolumeSliderDrag === true) {
      const fraction = getSliderFraction(event, volumeSliderBg);
      if (fraction != 0.0) {
        previousVolume = fraction;
      }
      isVolumeSliderDrag = false;
    }
  }

  progressSliderBg.addEventListener('mousedown', dragStart);
  volumeSliderBg.addEventListener('mousedown', dragStart);
  document.addEventListener('mousemove', dragMove);
  document.addEventListener('mouseup', dragEnd);

  playerContainer.addEventListener('click', function (event) {
    const target = event.target;
    const eventPath = event.composedPath();
    let fraction;
    switch (true) {
      case eventPath.includes(playButton):
        togglePlay(audio, playButton, pauseButton);
        break;
      case eventPath.includes(pauseButton):
        togglePlay(audio, playButton, pauseButton);
        break;
      case eventPath.includes(replayButton):
        replay(audio);
        break;
      case eventPath.includes(forwardButton):
        forward(audio);
        break;
      case eventPath.includes(playbackSpeedButton):
        speedPlay(audio, playbackSpeedButton);
        break;
      case eventPath.includes(volumeButton):
        toggleMute(audio, volumeSlider, volumeButton);
        break;
      case eventPath.includes(progressSliderBg):
        fraction = getSliderFraction(event, progressSliderBg);
        seekPosition(fraction, audio);
        updateSlider(progressSlider, fraction);
        break;
      case eventPath.includes(volumeSliderBg):
        fraction = getSliderFraction(event, volumeSliderBg);
        updateSlider(volumeSlider, fraction);
        updateVolume(audio, fraction);
        if (fraction != 0.0) {
          previousVolume = fraction;
        }
        break;
      case eventPath.includes(copyTimeButton):
        copyUrlTime(audio, copyMsg);
    }
  });
}

function getSliderFraction(event, Slider) {
  // const x = event.pageX - Slider.offsetLeft - 7;
  // let fraction = x / Slider.clientWidth;
  const rect = Slider.getBoundingClientRect();
  const x = event.clientX - rect.left;
  let fraction = x / Slider.clientWidth;

  fraction = Math.min(fraction, 1);
  fraction = Math.max(fraction, 0);
  return fraction;
}

function updateSlider(Slider, fraction) {
  Slider.style.width = (fraction * 100).toString() + '%';
}

function seekPosition(audio, fraction) {
  audio.currentTime = fraction * audio.duration;
}

function copyUrlTime(audio, copyMsg) {
  copyMsg.style.display = 'inline';
  copyMsg.style.opacity = 1;
  setTimeout(function () {
    copyMsg.style.opacity = 0;
    copyMsg.style.display = 'hide';
  }, 1000);
  //console.log(window.location.href);
  const url = 'site/episode1#';
  const time = secondsToMinuteSecond(audio.currentTime);
  const tempTextArea = document.createElement('textarea');
  tempTextArea.value = url + time;
  document.body.appendChild(tempTextArea);
  tempTextArea.select();
  tempTextArea.setSelectionRange(0, 1000);
  document.execCommand('copy');
  document.body.removeChild(tempTextArea);
}

function updatePlaybackTime(playbackTime, currentTime, duration) {
  if (duration > 3600) {
    var currentTimeString = secondsToHourMinuteSecond(currentTime);
    var durationString = secondsToHourMinuteSecond(duration);
  } else {
    var currentTimeString = secondsToMinuteSecond(currentTime);
    var durationString = secondsToMinuteSecond(duration);
  }
  // playbackTime.innerHTML = currentTimeString + ' / ' + durationString;
  playbackTime.innerHTML = currentTimeString;
}

function updateVolume(audio, fraction) {
  audio.volume = fraction;
  if (fraction === 0.0) {
    audio.muted = true;
  } else {
    audio.muted = false;
  }
}

function updateVolumeButton(volumeButton, fraction) {
  if (fraction === 0.0) {
    volumeButton.firstElementChild.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="22" viewBox="0 0 28 22" fill="none">
<path d="M14.3377 20.8667L8.65366 16.0427C8.41281 15.838 8.10707 15.7255 7.79099 15.7253H4.33366C3.62641 15.7253 2.94814 15.4444 2.44804 14.9443C1.94794 14.4442 1.66699 13.7659 1.66699 13.0587V8.944C1.66699 8.23675 1.94794 7.55848 2.44804 7.05838C2.94814 6.55828 3.62641 6.27733 4.33366 6.27733H7.79232C8.1084 6.27715 8.41414 6.16468 8.65499 5.96L14.3377 1.13333C14.5316 0.96875 14.7686 0.863087 15.0207 0.828811C15.2727 0.794535 15.5293 0.833077 15.7602 0.939888C15.9911 1.0467 16.1865 1.21732 16.3236 1.43162C16.4606 1.64592 16.5335 1.89496 16.5337 2.14933V19.8533C16.5335 20.1077 16.4606 20.3567 16.3236 20.571C16.1865 20.7853 15.9911 20.956 15.7602 21.0628C15.5293 21.1696 15.2727 21.2081 15.0207 21.1739C14.7686 21.1396 14.5316 21.0339 14.3377 20.8693V20.8667Z" stroke="#6B7280" stroke-width="1.5" stroke-linejoin="round"/>
</svg>`;
  } else if (fraction < 0.5) {
    volumeButton.firstElementChild.innerHTML = `<svg width="28" height="22" viewBox="0 0 28 22" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3377 20.8667L8.65366 16.0427C8.41281 15.838 8.10707 15.7255 7.79099 15.7253H4.33366C3.62641 15.7253 2.94814 15.4444 2.44804 14.9443C1.94794 14.4442 1.66699 13.7659 1.66699 13.0587V8.944C1.66699 8.23675 1.94794 7.55848 2.44804 7.05838C2.94814 6.55828 3.62641 6.27733 4.33366 6.27733H7.79232C8.1084 6.27715 8.41414 6.16468 8.65499 5.96L14.3377 1.13333C14.5316 0.96875 14.7686 0.863087 15.0207 0.828811C15.2727 0.794535 15.5293 0.833077 15.7602 0.939888C15.9911 1.0467 16.1865 1.21732 16.3236 1.43162C16.4606 1.64592 16.5335 1.89496 16.5337 2.14933V19.8533C16.5335 20.1077 16.4606 20.3567 16.3236 20.571C16.1865 20.7853 15.9911 20.956 15.7602 21.0628C15.5293 21.1696 15.2727 21.2081 15.0207 21.1739C14.7686 21.1396 14.5316 21.0339 14.3377 20.8693V20.8667Z" stroke="#6B7280" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M 20.2188 6.3893 C 20.8588 6.856 21.3921 7.528 21.7628 8.3386 C 22.1321 9.148 22.3281 10.0653 22.3281 11 C 22.3281 11.9333 22.1321 12.8533 21.7628 13.6613 C 21.3921 14.4706 20.8601 15.144 20.2188 15.6106" stroke="#6B7280" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
  } else {
    volumeButton.firstElementChild.innerHTML = `<svg width="28" height="22" viewBox="0 0 28 22" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3377 20.8667L8.65366 16.0427C8.41281 15.838 8.10707 15.7255 7.79099 15.7253H4.33366C3.62641 15.7253 2.94814 15.4444 2.44804 14.9443C1.94794 14.4442 1.66699 13.7659 1.66699 13.0587V8.944C1.66699 8.23675 1.94794 7.55848 2.44804 7.05838C2.94814 6.55828 3.62641 6.27733 4.33366 6.27733H7.79232C8.1084 6.27715 8.41414 6.16468 8.65499 5.96L14.3377 1.13333C14.5316 0.96875 14.7686 0.863087 15.0207 0.828811C15.2727 0.794535 15.5293 0.833077 15.7602 0.939888C15.9911 1.0467 16.1865 1.21732 16.3236 1.43162C16.4606 1.64592 16.5335 1.89496 16.5337 2.14933V19.8533C16.5335 20.1077 16.4606 20.3567 16.3236 20.571C16.1865 20.7853 15.9911 20.956 15.7602 21.0628C15.5293 21.1696 15.2727 21.2081 15.0207 21.1739C14.7686 21.1396 14.5316 21.0339 14.3377 20.8693V20.8667Z" stroke="#6B7280" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M20.2188 6.38931C20.8588 6.85597 21.3921 7.52797 21.7628 8.33864C22.1321 9.14797 22.3281 10.0653 22.3281 11C22.3281 11.9333 22.1321 12.8533 21.7628 13.6613C21.3921 14.4706 20.8601 15.144 20.2188 15.6106M22.9334 3.56531C23.9668 4.31864 24.8267 5.40264 25.4227 6.70797C26.0188 8.01197 26.3334 9.49331 26.3334 11C26.3334 12.5066 26.0188 13.9866 25.4227 15.2933C24.8254 16.5973 23.9668 17.6813 22.9334 18.4346" stroke="#6B7280" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
  }
}

function speedPlay(audio, playbackSpeedButton) {
  const span = playbackSpeedButton.querySelector('span');
  switch (audio.playbackRate) {
    case 1:
      audio.playbackRate = 1.5;
      span.innerHTML = '&times;1.5';
      break;
    case 1.5:
      audio.playbackRate = 2;
      span.innerHTML = '&times;2';
      break;
    case 2:
      audio.playbackRate = 0.75;
      span.innerHTML = '&times;0.75';
      break;
    case 0.75:
      audio.playbackRate = 1;
      span.innerHTML = '';
      break;
    default:
      audio.playbackRate = 1;
      span.innerHTML = '';
  }
}

function replay(audio) {
  audio.currentTime = audio.currentTime - 10;
}

function forward(audio) {
  audio.currentTime = audio.currentTime + 30;
}

function secondsToMinuteSecond(s) {
  const minutes = Math.floor(s / 60).toString();
  const seconds = Math.floor(s % 60).toString();
  return minutes.padStart(2, '0') + ':' + seconds.padStart(2, '0');
}

function secondsToHourMinuteSecond(s) {
  const hours = Math.floor(s / 3600)
    .toString()
    .padStart(2, '0');
  const minutes = Math.floor((s % 3600) / 60)
    .toString()
    .padStart(2, '0');
  const seconds = Math.floor((s % 3600) % 60)
    .toString()
    .padStart(2, '0');
  return hours + ':' + minutes + ':' + seconds;
}

function togglePlay(audio, playButton, pauseButton) {
  if (audio.paused) {
    audio.play();
  } else {
    audio.pause();
  }
}

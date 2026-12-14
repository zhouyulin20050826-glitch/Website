const carousel = document.querySelector('.work-carousel');
const slides = [...carousel.querySelectorAll('.work-slide')];
const position = document.querySelector('.work-position');
function currentSlide() {
  return Math.round(carousel.scrollLeft / carousel.clientWidth);
}
function showSlide(index) {
  slides[Math.max(0, Math.min(index, slides.length - 1))].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
}
document.querySelector('.work-prev').addEventListener('click', () => showSlide(currentSlide() - 1));
document.querySelector('.work-next').addEventListener('click', () => showSlide(currentSlide() + 1));
carousel.addEventListener('scroll', () => { position.textContent = `${String(currentSlide() + 1).padStart(2, '0')} / 05`; }, { passive: true });
carousel.querySelectorAll('video').forEach(video => video.addEventListener('play', () => {
  carousel.querySelectorAll('video').forEach(other => { if (other !== video) other.pause(); });
}));

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
document.querySelector('.photo-trigger').addEventListener('click', async () => {
  const overlay = document.createElement('div');
  overlay.className = 'photo-overlay';
  overlay.innerHTML = '<div class="photo-panel" role="dialog" aria-modal="true" aria-label="Take a photo"><video autoplay muted playsinline></video><img hidden alt="Your captured photo"><div class="photo-countdown" aria-live="assertive"></div><p class="photo-status">Allow camera access to take a photo.</p><button type="button" class="photo-close">Close</button><a class="photo-download" hidden download="personal-photo.png">Download photo</a></div>';
  document.body.append(overlay);
  const video = overlay.querySelector('video');
  const image = overlay.querySelector('img');
  const countdown = overlay.querySelector('.photo-countdown');
  const status = overlay.querySelector('.photo-status');
  const download = overlay.querySelector('.photo-download');
  let stream, closed = false;
  const close = () => {
    closed = true;
    stream?.getTracks().forEach(track => track.stop());
    document.removeEventListener('keydown', onKeydown);
    overlay.remove();
  };
  const onKeydown = event => { if (event.key === 'Escape') close(); };
  overlay.querySelector('.photo-close').addEventListener('click', close);
  document.addEventListener('keydown', onKeydown);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    if (closed) { stream.getTracks().forEach(track => track.stop()); return; }
    video.srcObject = stream;
    await video.play();
    for (const number of [3, 2, 1]) {
      if (closed) return;
      status.textContent = 'Taking a photo';
      countdown.textContent = String(number);
      await wait(1000);
    }
    if (closed) return;
    countdown.textContent = '';
    status.textContent = 'Hold still…';
    await wait(2000);
    if (closed) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const photo = canvas.toDataURL('image/png');
    image.src = photo;
    download.href = photo;
    image.hidden = false;
    download.hidden = false;
    video.hidden = true;
    status.textContent = 'Photo captured';
    stream.getTracks().forEach(track => track.stop());
  } catch {
    stream?.getTracks().forEach(track => track.stop());
    if (!closed) status.textContent = 'Camera unavailable. Please allow camera access and try again.';
  }
});

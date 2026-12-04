// Third-party script: served as-is from /public, not processed by the bundler, so it has no applicationKey

// Detected as third-party: setTimeout callback
setTimeout(function thirdPartyTimeout() {
  throw new Error('third-party setTimeout error');
}, 100);

// Not detected: asynchronously dispatched event listener
const image = new Image();
image.addEventListener('error', function thirdPartyAsyncListener() {
  throw new Error('third-party async addEventListener error');
});
image.src = 'data:,not-an-image';

// Not detected: listener dispatched synchronously (an iframe without src fires `load` inside appendChild)
const iframe = document.createElement('iframe');
iframe.addEventListener('load', function thirdPartyListener() {
  throw new Error('third-party addEventListener error');
});
document.body.appendChild(iframe);

# thirdPartyErrorFilterIntegration: SDK's own frames break third-party detection

Minimal Next.js app that shows two cases where `thirdPartyErrorFilterIntegration` does not tag
(or drop) errors that come entirely from a third-party script, because a frame of the Sentry SDK
itself is in the stack. The SDK is bundled into the app, so its frames carry the application key.

- `@sentry/nextjs` 10.78.0, Next.js 15.5.29 (webpack build)
- Also reproduces with `@sentry/nextjs` 11.23.0 (change the version in `package.json`)

## Setup

- `next.config.mjs`: `withSentryConfig` with `applicationKey: 'repro-app'`
- `instrumentation-client.js`: `Sentry.init` with
  `thirdPartyErrorFilterIntegration({ filterKeys: ['repro-app'], behaviour: 'apply-tag-if-exclusively-contains-third-party-frames', ignoreSentryInternalFrames: true })`.
  `beforeSend` renders the result on the page and drops the event (nothing is sent).
- `public/third-party-*.js`: "third-party" scripts served as-is, not processed by the bundler,
  loaded after `Sentry.init`.

## Run

```sh
npm install
npm run build
npm start
```

Open in Chrome:

- http://localhost:3000/?case=fetch — failed `fetch` in a third-party script
- http://localhost:3000/?case=listener — errors in third-party `setTimeout` / `addEventListener` callbacks

Each event is printed as `error | mechanism | third_party_code`, followed by its frames
(`firstParty=true` means the frame has the application key in `module_metadata`).

## Case 1: `fetch` instrumentation frame

```text
TypeError: Failed to fetch (nonexistent.invalid) | auto.browser.global_handlers.onunhandledrejection | third_party_code=false
  [0] third-party-fetch.js ? firstParty=false
  [1] main-5a574ebf1c98acb7.js ? firstParty=true
```

Frame `[1]` is the SDK's fetch instrumentation (`@sentry/core/build/esm/instrument/fetch.js`).
`ignoreSentryInternalFrames` only checks the frame at index 0 and only recognizes `sentryWrapped`.

## Case 2: minified `sentryWrapped` frame in event listeners

```text
Error: third-party setTimeout error | auto.browser.browserapierrors.setTimeout | third_party_code=true
  [0] main-5a574ebf1c98acb7.js r firstParty=true
  [1] third-party-listener.js thirdPartyTimeout firstParty=false

Error: third-party async addEventListener error | auto.browser.browserapierrors.addEventListener | third_party_code=false
  [0] main-5a574ebf1c98acb7.js Image.r firstParty=true
  [1] third-party-listener.js Image.thirdPartyAsyncListener firstParty=false

Error: third-party addEventListener error | auto.browser.browserapierrors.addEventListener | third_party_code=false
  [0] third-party-listener.js ? firstParty=false
  [1] main-5a574ebf1c98acb7.js HTMLIFrameElement.r firstParty=true
  [2] third-party-listener.js HTMLIFrameElement.thirdPartyListener firstParty=false
```

- `setTimeout`: the minified `sentryWrapped` frame is named `r` and is detected.
- Async listener: V8 prefixes the name with the receiver type (`Image.r`), so the
  `function.length <= 2` check in `isLikelyMinifiedSentryWrappedFrame` fails.
- Sync listener (an iframe without `src` fires `load` inside `appendChild`): `sentryWrapped` is not
  at index 0, and only index 0 is checked.

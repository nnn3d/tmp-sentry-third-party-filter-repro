import * as Sentry from '@sentry/nextjs';

Sentry.init({
  // Fake DSN: beforeSend drops every event, nothing is sent
  dsn: 'https://public@o0.ingest.sentry.io/0',
  integrations: [
    Sentry.thirdPartyErrorFilterIntegration({
      filterKeys: ['repro-app'],
      behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
      ignoreSentryInternalFrames: true,
    }),
  ],
  beforeSend(event) {
    const exception = event.exception.values.at(-1);
    const result = {
      error: `${exception.type}: ${exception.value}`,
      mechanism: exception.mechanism?.type,
      third_party_code: event.tags?.third_party_code ?? false,
      frames: exception.stacktrace.frames.map((frame) => ({
        file: frame.filename.split('/').pop(),
        function: frame.function,
        firstParty: Object.keys(frame.module_metadata ?? {}).length > 0,
      })),
    };
    window.results = [...(window.results ?? []), result];
    window.dispatchEvent(new Event('repro-result'));
    return null;
  },
});

// Third-party script, loaded after Sentry.init like a tag manager does.
// /?case=fetch or /?case=listener
const scriptCase = new URLSearchParams(window.location.search).get('case') ?? 'fetch';
const script = document.createElement('script');
script.src = `/third-party-${scriptCase}.js`;
document.body.appendChild(script);

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

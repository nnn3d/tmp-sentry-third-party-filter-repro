import { useEffect, useState } from 'react';

const format = (result) =>
  [
    `${result.error} | ${result.mechanism} | third_party_code=${result.third_party_code}`,
    ...result.frames.map(
      (frame, index) => `  [${index}] ${frame.file} ${frame.function} firstParty=${frame.firstParty}`
    ),
  ].join('\n');

export default function Home() {
  const [results, setResults] = useState([]);

  useEffect(() => {
    const update = () => setResults([...(window.results ?? [])]);
    update();
    window.addEventListener('repro-result', update);
    return () => window.removeEventListener('repro-result', update);
  }, []);

  return (
    <main>
      <p>
        <a href="/?case=fetch">fetch</a> | <a href="/?case=listener">event listener</a>
      </p>
      <pre id="log">{results.map(format).join('\n\n')}</pre>
    </main>
  );
}

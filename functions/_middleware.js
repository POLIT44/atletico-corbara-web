const maintenance = `<!doctype html>
<html lang="it">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sito in manutenzione</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center;
    background: #0b2b1d; color: #faf9ef; font: 1.125rem system-ui, sans-serif; }
  main { max-width: 34rem; padding: 2rem; }
  h1 { font-size: clamp(2rem, 7vw, 3.5rem); line-height: 1.1; }
  p { color: #c3d3b4; }
</style>
<main>
  <h1>Sito in manutenzione</h1>
  <p>Il sito è temporaneamente sospeso. Torna a trovarci più avanti.</p>
</main>
</html>`;

export function onRequest({ request }) {
  return new Response(request.method === 'HEAD' ? null : maintenance, {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>La ruta tuvo un tropiezo · Boyacá</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root { color-scheme: light; --ink: #172010; --bone: #f8f5ed; --moss: #526b3b; --ochre: #c8943d; --muted: #66705b; }
      * { box-sizing: border-box; }
      body { font: 16px/1.55 Arial, Helvetica, sans-serif; background: var(--bone); color: var(--ink); display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { position: relative; max-width: 38rem; width: 100%; overflow: hidden; text-align: center; padding: 3rem 2rem; border: 1px solid rgba(82,107,59,.16); border-radius: 2rem; background: rgba(255,255,255,.72); box-shadow: 0 24px 60px -28px rgba(23,32,16,.4); }
      .card::after { content: ""; position: absolute; width: 14rem; height: 14rem; right: -6rem; top: -6rem; border-radius: 50%; background: rgba(200,148,61,.15); }
      .eyebrow { position: relative; z-index: 1; color: var(--ochre); font: italic 1.5rem Georgia, serif; }
      h1 { position: relative; z-index: 1; font: 500 2.4rem/1.05 Georgia, serif; margin: .6rem 0 1rem; }
      p { position: relative; z-index: 1; color: var(--muted); margin: 0 auto 1.75rem; max-width: 30rem; }
      .actions { position: relative; z-index: 1; display: flex; gap: .65rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: .75rem 1.2rem; border-radius: 999px; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid rgba(82,107,59,.25); }
      .primary { background: var(--moss); color: white; border-color: var(--moss); }
      .secondary { background: transparent; color: var(--ink); }
    </style>
  </head>
  <body>
    <main class="card" role="alert">
      <div class="eyebrow">Boyacá le dejó una pista</div>
      <h1>La ruta tuvo un tropiezo</h1>
      <p>Ocurrió un problema temporal al cargar este módulo. Puede intentar de nuevo o regresar al inicio para continuar explorando.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Intentar de nuevo</button>
        <a class="secondary" href="/">Ir al inicio</a>
      </div>
    </main>
  </body>
</html>`;
}

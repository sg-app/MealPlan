import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import pool from './db.js';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = createApp(pool);

// Statisches Frontend ausliefern (im Docker-Image / Produktion vorhanden)
const distCandidates = [
  path.resolve(__dirname, '../../frontend/dist'),
  path.resolve(process.cwd(), 'frontend/dist'),
];
const frontendDist = distCandidates.find((dir) => fs.existsSync(dir));

if (frontendDist) {
  app.use(express.static(frontendDist));
  // SPA-Fallback: alle nicht-API-Pfade an index.html
  app.get(/^\/(?!api).*/, (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
  console.log(`Frontend wird ausgeliefert: ${frontendDist}`);
}

const port = Number(process.env.PORT ?? 8080);

app.listen(port, () => {
  console.log(
    `MealPlan API läuft auf http://localhost:${port} (Version ${process.env.VERSION ?? '0.0.0-dev'})`,
  );
});

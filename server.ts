// server.ts — Express SSR server (dev + production)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Transform } from "node:stream";
import express from "express";
import type { ViteDevServer } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === "production";
const PORT = Number(process.env.PORT) || 3000;

async function createServer() {
  const app = express();
  let vite: ViteDevServer | undefined;

  if (!isProd) {
    const { createServer: createVite } = await import("vite");
    vite = await createVite({
      server: { middlewareMode: true },
      appType: "custom",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, "dist/client"), { index: false }));
  }

  app.use("*", async (req, res) => {
    const url = req.originalUrl;

    try {
      // ── 1. Load & transform HTML template ──────────────────────────────
      let template = fs.readFileSync(
        isProd
          ? path.resolve(__dirname, "dist/client/index.html")
          : path.resolve(__dirname, "index.html"),
        "utf-8"
      );
      if (!isProd) {
        template = await vite!.transformIndexHtml(url, template);
      }
      const [htmlBefore, htmlAfter] = template.split("<!--ssr-outlet-->");

      // ── 2. Load server render function ─────────────────────────────────
      type RenderFn = (req: Request) => Promise<{
        pipe: (s: NodeJS.WritableStream) => void;
        abort: () => void;
      }>;
      let render: RenderFn;
      if (!isProd) {
        const mod = await vite!.ssrLoadModule("/src/entry-server.tsx");
        render = mod.render;
      } else {
        const mod = await import("./dist/server/entry-server.js" as string);
        render = (mod as { render: RenderFn }).render;
      }

      // ── 3. Build a Web Request for React Router ─────────────────────────
      const request = new Request(
        `http://${req.headers.host ?? "localhost"}${url}`,
        {
          method: req.method,
          headers: req.headers as Record<string, string>,
        }
      );

      // ── 4. Render + stream ──────────────────────────────────────────────
      res.setHeader("Content-Type", "text/html");
      res.status(200);
      res.write(htmlBefore);

      const { pipe } = await render(request);

      // Append closing HTML after the React stream finishes
      const appendTail = new Transform({
        transform(chunk, _enc, cb) {
          this.push(chunk);
          cb();
        },
        flush(cb) {
          this.push(htmlAfter);
          cb();
        },
      });

      appendTail.pipe(res);
      pipe(appendTail);
    } catch (err: unknown) {
      if (vite) vite.ssrFixStacktrace(err as Error);
      console.error(err);
      res.status(500).end((err as Error).stack);
    }
  });

  app.listen(PORT, () =>
    console.log(`\n  ➜  SSR server: http://localhost:${PORT}\n`)
  );
}

createServer();

// src/entry-server.tsx
import { StrictMode } from "react";
import { renderToPipeableStream } from "react-dom/server";
import {
  createStaticHandler,
  createStaticRouter,
  StaticRouterProvider,
} from "react-router";
import { routes } from "./router";

export async function render(request: Request) {
  // 1. Let React Router resolve the matched route on the server
  const handler = createStaticHandler(routes);
  const context = await handler.query(request);

  // If React Router returns a redirect Response, forward it
  if (context instanceof Response) {
    throw context;
  }

  const router = createStaticRouter(handler.dataRoutes, context);

  // 2. Stream HTML to the client
  return new Promise<{
    pipe: (s: NodeJS.WritableStream) => void;
    abort: () => void;
  }>((resolve, reject) => {
    const { pipe, abort } = renderToPipeableStream(
      <StrictMode>
        <StaticRouterProvider router={router} context={context} />
      </StrictMode>,
      {
        onShellReady() {
          resolve({ pipe, abort });
        },
        onError(err) {
          console.error(err);
          reject(err);
        },
      },
    );
  });
}

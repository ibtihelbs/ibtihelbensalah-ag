// router.tsx — shared route definitions for client + server
import type { RouteObject } from "react-router-dom";
import Root from "./pages/Roots";
import Home from "./pages/Home";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";

// Route definitions shared between client (createBrowserRouter)
// and server (createStaticHandler / createStaticRouter)
export const routes: RouteObject[] = [
  {
    path: "/",
    element: <Root />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "blog",
        element: <Blog />,
      },
      {
        path: "blog/:id",
        element: <BlogPost />,
      },
    ],
  },
];

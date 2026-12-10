const todoController = require("./controllers/todoController");
const { HttpError } = require("./utils/http");

// Each route: path pattern -> { METHOD: handler }
const routes = [
  {
    pattern: /^\/todos$/,
    handlers: {
      GET: todoController.list,
      POST: todoController.create,
    },
  },
  {
    pattern: /^\/todos\/([^/]+)$/,
    paramNames: ["id"],
    handlers: {
      GET: todoController.getOne,
      PUT: todoController.replace,
      PATCH: todoController.patch,
      DELETE: todoController.remove,
    },
  },
];

function matchRoute(pathname) {
  for (const route of routes) {
    const match = pathname.match(route.pattern);
    if (match) {
      const params = {};
      (route.paramNames || []).forEach((name, i) => {
        params[name] = decodeURIComponent(match[i + 1]);
      });
      return { route, params };
    }
  }
  return null;
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;

  const found = matchRoute(pathname);
  if (!found) {
    throw new HttpError(404, `Route ${req.method} ${pathname} not found`);
  }

  const handler = found.route.handlers[req.method];
  if (!handler) {
    res.setHeader("Allow", Object.keys(found.route.handlers).join(", "));
    throw new HttpError(405, `Method ${req.method} not allowed on ${pathname}`);
  }

  await handler(req, res, { params: found.params, query: url.searchParams });
}

module.exports = { handleRequest };

const { createServer } = require("./src/app");
const store = require("./src/data/todos");

const PORT = Number(process.env.PORT) || 3000;

// A few tasks so the API is not empty on first start
store.reset([
  { title: "Read about HTTP methods and status codes", completed: true },
  { title: "Build the To-Do REST API" },
  { title: "Test every route with Postman" },
]);

const server = createServer();

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

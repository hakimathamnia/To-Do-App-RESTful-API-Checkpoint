process.env.NODE_ENV = "test";

const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("../src/app");
const store = require("../src/data/todos");

let server;
let baseUrl;

before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

beforeEach(() => {
  store.reset([
    { title: "First task", completed: true },
    { title: "Second task" },
  ]);
});

function request(method, path, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  return fetch(baseUrl + path, options);
}

test("GET /todos returns every task", async () => {
  const res = await request("GET", "/todos");
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.equal(json.count, 2);
});

test("GET /todos?completed=false filters the tasks", async () => {
  const res = await request("GET", "/todos?completed=false");
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.deepEqual(json.data, [{ id: 2, title: "Second task", completed: false }]);
});

test("GET /todos?completed=maybe is rejected", async () => {
  const res = await request("GET", "/todos?completed=maybe");
  assert.equal(res.status, 400);
});

test("GET /todos/:id returns one task", async () => {
  const res = await request("GET", "/todos/1");
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.equal(json.data.title, "First task");
});

test("GET /todos/:id handles unknown and invalid ids", async () => {
  assert.equal((await request("GET", "/todos/99")).status, 404);
  assert.equal((await request("GET", "/todos/abc")).status, 400);
});

test("POST /todos creates a task with completed=false by default", async () => {
  const res = await request("POST", "/todos", { title: "  New task  " });
  const json = await res.json();

  assert.equal(res.status, 201);
  assert.equal(res.headers.get("location"), "/todos/3");
  assert.deepEqual(json.data, { id: 3, title: "New task", completed: false });
});

test("POST /todos validates the body", async () => {
  assert.equal((await request("POST", "/todos", { title: "" })).status, 422);
  assert.equal((await request("POST", "/todos", { title: "x", completed: "yes" })).status, 422);
  assert.equal((await request("POST", "/todos", { title: "x", priority: 1 })).status, 422);
  assert.equal((await request("POST", "/todos", [1, 2])).status, 422);
  assert.equal((await request("POST", "/todos", "{ not json")).status, 400);
  assert.equal((await request("POST", "/todos")).status, 400);
});

test("PUT /todos/:id replaces the task", async () => {
  const res = await request("PUT", "/todos/1", { title: "Replaced" });
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.deepEqual(json.data, { id: 1, title: "Replaced", completed: false });
});

test("PUT /todos/:id requires a title", async () => {
  const res = await request("PUT", "/todos/1", { completed: true });
  assert.equal(res.status, 422);
});

test("PATCH /todos/:id updates only the given fields", async () => {
  const res = await request("PATCH", "/todos/2", { completed: true });
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.deepEqual(json.data, { id: 2, title: "Second task", completed: true });
});

test("PATCH /todos/:id with an empty object is rejected", async () => {
  const res = await request("PATCH", "/todos/2", {});
  assert.equal(res.status, 422);
});

test("DELETE /todos/:id removes the task", async () => {
  assert.equal((await request("DELETE", "/todos/1")).status, 204);
  assert.equal((await request("GET", "/todos/1")).status, 404);
  assert.equal((await request("DELETE", "/todos/1")).status, 404);
});

test("unsupported method returns 405 with an Allow header", async () => {
  const res = await request("DELETE", "/todos");

  assert.equal(res.status, 405);
  assert.equal(res.headers.get("allow"), "GET, POST");
});

test("unknown route returns 404", async () => {
  assert.equal((await request("GET", "/users")).status, 404);
});

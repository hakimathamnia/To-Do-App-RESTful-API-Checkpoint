const store = require("../data/todos");
const { HttpError, sendJson, sendNoContent, readJsonBody } = require("../utils/http");
const { validateTodo, parseId } = require("../utils/validation");

function getIdOrFail(rawId) {
  const id = parseId(rawId);
  if (id === null) {
    throw new HttpError(400, "Task id must be a positive integer");
  }
  return id;
}

function getTodoOrFail(id) {
  const todo = store.findById(id);
  if (!todo) {
    throw new HttpError(404, `Task ${id} not found`);
  }
  return todo;
}

async function getBodyOrFail(req, options) {
  const data = await readJsonBody(req);
  const errors = validateTodo(data, options);
  if (errors.length > 0) {
    throw new HttpError(422, "Validation failed", errors);
  }
  return data;
}

// GET /todos?completed=true|false
function list(req, res, { query }) {
  const completed = query.get("completed");
  let todos = store.findAll();

  if (completed !== null) {
    if (completed !== "true" && completed !== "false") {
      throw new HttpError(400, "Query parameter completed must be true or false");
    }
    todos = todos.filter((todo) => todo.completed === (completed === "true"));
  }

  sendJson(res, 200, { count: todos.length, data: todos });
}

// GET /todos/:id
function getOne(req, res, { params }) {
  const todo = getTodoOrFail(getIdOrFail(params.id));
  sendJson(res, 200, { data: todo });
}

// POST /todos
async function create(req, res) {
  const data = await getBodyOrFail(req);
  const todo = store.create({
    title: data.title.trim(),
    completed: data.completed ?? false,
  });

  res.setHeader("Location", `/todos/${todo.id}`);
  sendJson(res, 201, { data: todo });
}

// PUT /todos/:id  -> replaces the task
async function replace(req, res, { params }) {
  const id = getIdOrFail(params.id);
  getTodoOrFail(id);

  const data = await getBodyOrFail(req);
  const todo = store.update(id, {
    title: data.title.trim(),
    completed: data.completed ?? false,
  });

  sendJson(res, 200, { data: todo });
}

// PATCH /todos/:id  -> updates only the fields sent
async function patch(req, res, { params }) {
  const id = getIdOrFail(params.id);
  getTodoOrFail(id);

  const data = await getBodyOrFail(req, { partial: true });
  const changes = {};
  if ("title" in data) changes.title = data.title.trim();
  if ("completed" in data) changes.completed = data.completed;

  sendJson(res, 200, { data: store.update(id, changes) });
}

// DELETE /todos/:id
function remove(req, res, { params }) {
  const id = getIdOrFail(params.id);
  getTodoOrFail(id);

  store.remove(id);
  sendNoContent(res);
}

module.exports = { list, getOne, create, replace, patch, remove };

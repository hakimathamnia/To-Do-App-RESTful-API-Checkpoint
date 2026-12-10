// In-memory store. Data is lost when the server restarts.

let todos = [];
let nextId = 1;

function findAll() {
  return todos;
}

function findById(id) {
  return todos.find((todo) => todo.id === id);
}

function create({ title, completed = false }) {
  const todo = { id: nextId++, title, completed };
  todos.push(todo);
  return todo;
}

function update(id, changes) {
  const todo = findById(id);
  if (!todo) return null;

  Object.assign(todo, changes);
  return todo;
}

function remove(id) {
  const index = todos.findIndex((todo) => todo.id === id);
  if (index === -1) return null;

  return todos.splice(index, 1)[0];
}

// Used by the tests to start from a known state
function reset(initial = []) {
  todos = initial.map((todo, i) => ({
    id: i + 1,
    title: todo.title,
    completed: todo.completed ?? false,
  }));
  nextId = todos.length + 1;
}

module.exports = { findAll, findById, create, update, remove, reset };

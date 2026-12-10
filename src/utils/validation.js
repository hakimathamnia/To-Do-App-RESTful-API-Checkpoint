const ALLOWED_FIELDS = ["title", "completed"];

/**
 * Validates a task payload.
 * - create / replace (PUT): title is required
 * - partial update (PATCH): every field is optional, but at least one is expected
 * Returns an array of error messages (empty when the payload is valid).
 */
function validateTodo(data, { partial = false } = {}) {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return ["Body must be a JSON object"];
  }

  const errors = [];

  const unknown = Object.keys(data).filter((key) => !ALLOWED_FIELDS.includes(key));
  if (unknown.length > 0) {
    errors.push(`Unknown field(s): ${unknown.join(", ")}`);
  }

  if (!partial || "title" in data) {
    if (typeof data.title !== "string" || data.title.trim() === "") {
      errors.push("title is required and must be a non-empty string");
    } else if (data.title.trim().length > 200) {
      errors.push("title must not exceed 200 characters");
    }
  }

  if ("completed" in data && typeof data.completed !== "boolean") {
    errors.push("completed must be a boolean");
  }

  if (partial && !("title" in data) && !("completed" in data)) {
    errors.push("Provide at least one field to update: title or completed");
  }

  return errors;
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

module.exports = { validateTodo, parseId };

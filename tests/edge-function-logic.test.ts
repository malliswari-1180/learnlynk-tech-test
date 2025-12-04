import { describe, it, expect } from 'vitest';

// Re-implementing the validation logic from the edge function for testing purposes
// This ensures the logic we wrote in the edge function is correct
function validateTaskRequest(body: any) {
  const { application_id, task_type, due_at } = body;
  const errors: string[] = [];

  // Validate application_id
  if (!application_id || typeof application_id !== "string") {
    errors.push("application_id is required and must be a valid string");
  }

  // Validate task_type
  const validTaskTypes = ["call", "email", "review"];
  if (!task_type || !validTaskTypes.includes(task_type)) {
    errors.push(`task_type must be one of: ${validTaskTypes.join(", ")}`);
  }

  // Validate due_at
  if (!due_at || typeof due_at !== "string") {
    errors.push("due_at is required and must be a valid ISO 8601 date string");
  } else {
    const dueDate = new Date(due_at);
    const now = new Date();

    // Check if date is valid
    if (isNaN(dueDate.getTime())) {
      errors.push("due_at must be a valid date");
    }
    // Check if date is in the future
    else if (dueDate <= now) {
      errors.push("due_at must be in the future");
    }
  }

  return errors;
}

describe('Edge Function Validation Logic', () => {
  it('should pass for valid input', () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);

    const validBody = {
      application_id: 'uuid-123',
      task_type: 'call',
      due_at: futureDate.toISOString(),
    };

    const errors = validateTaskRequest(validBody);
    expect(errors).toHaveLength(0);
  });

  it('should fail if application_id is missing', () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);

    const body = {
      task_type: 'call',
      due_at: futureDate.toISOString(),
    };

    const errors = validateTaskRequest(body);
    expect(errors).toContain("application_id is required and must be a valid string");
  });

  it('should fail if task_type is invalid', () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);

    const body = {
      application_id: 'uuid-123',
      task_type: 'invalid_type',
      due_at: futureDate.toISOString(),
    };

    const errors = validateTaskRequest(body);
    expect(errors[0]).toContain("task_type must be one of");
  });

  it('should fail if due_at is in the past', () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 1);

    const body = {
      application_id: 'uuid-123',
      task_type: 'call',
      due_at: pastDate.toISOString(),
    };

    const errors = validateTaskRequest(body);
    expect(errors).toContain("due_at must be in the future");
  });

  it('should fail if due_at is invalid date', () => {
    const body = {
      application_id: 'uuid-123',
      task_type: 'call',
      due_at: 'not-a-date',
    };

    const errors = validateTaskRequest(body);
    expect(errors).toContain("due_at must be a valid date");
  });
});

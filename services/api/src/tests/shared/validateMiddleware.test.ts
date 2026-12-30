import { describe, expect, it, vi } from "vitest";

import { validate } from "../../middlewares/validate.middleware";
import { HealthSchema } from "../../modules/health/validations/HealthValidation";

describe("validate middleware", () => {
  it("accepts a GET request, whose body is undefined in Express 5", async () => {
    const next = vi.fn();
    const status = vi.fn();

    await validate(HealthSchema)(
      { body: undefined, params: {}, query: {} } as never,
      { status } as never,
      next
    );

    expect(next).toHaveBeenCalledWith();
    expect(status).not.toHaveBeenCalled();
  });
});

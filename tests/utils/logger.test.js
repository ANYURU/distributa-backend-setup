const logger = require("../../src/utils/logger");

describe("logger", () => {
  let consoleSpy;

  beforeEach(() => {
    consoleSpy = {
      log: jest.spyOn(console, "log").mockImplementation(),
      error: jest.spyOn(console, "error").mockImplementation(),
      warn: jest.spyOn(console, "warn").mockImplementation(),
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test("info should log to the console with the INFO prefix", () => {
    const message = "Test info message";
    const arg = { data: "arg" };

    logger.info(message, arg);

    expect(consoleSpy.log).toHaveBeenCalledWith(
      "[INFO] Test info message",
      arg
    );
    expect(consoleSpy.log).toHaveBeenCalledTimes(1);
  });

  test("error should log to the console with the ERROR prefix", () => {
    const message = "Test error message";
    const error = new Error("Something went wrong");

    logger.error(message, error);

    expect(consoleSpy.error).toHaveBeenCalledWith(
      "[ERROR] Test error message",
      error
    );
    expect(consoleSpy.error).toHaveBeenCalledTimes(1);
  });

  test("warn should log to the console with the WARN prefix", () => {
    const message = "Test warning message";

    logger.warn(message);

    expect(consoleSpy.warn).toHaveBeenCalledWith("[WARN] Test warning message");
    expect(consoleSpy.warn).toHaveBeenCalledTimes(1);
  });

  test("logger methods should handle multiple arguments", () => {
    const message = "Test message";
    const arg1 = { id: 1 };
    const arg2 = "second arg";

    logger.info(message, arg1, arg2);

    expect(consoleSpy.log).toHaveBeenCalledWith(
      "[INFO] Test message",
      arg1,
      arg2
    );
  });
});

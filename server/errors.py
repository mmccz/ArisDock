"""Coded application errors.

Every failure that reaches the HTTP API carries a stable, machine-readable
code plus a human-readable Chinese message. The message is what logs and the
zh UI show; web/js/i18n.js maps the code to English and Japanese, so renaming
a code means updating that table too (the frontend smoke guards the pairing).

The subclasses below keep the builtin exception types old callers catch
(ValueError / FileExistsError / FileNotFoundError), so existing tests and
internal try/except blocks keep working.
"""
from __future__ import annotations


class AppError(Exception):
    """An error the HTTP layer can describe to the user."""

    code = "INTERNAL"
    status = 400

    def __init__(self, code: str, message: str, status: int = 400, **params):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.params = params

    def payload(self) -> dict:
        """JSON body for the API: zh text fallback plus the stable code."""
        out = {"error": self.message, "code": self.code}
        if self.params:
            out["params"] = self.params
        return out


class InvalidNameError(AppError, ValueError):
    """Config name rejected by validation or by the path-traversal check."""

    def __init__(self, message: str = "名称不合法", code: str = "INVALID_NAME", **params):
        super().__init__(code, message, 400, **params)


class ConfigExistsError(AppError, FileExistsError):
    def __init__(self, message: str = "配置已存在", code: str = "CONFIG_EXISTS", **params):
        super().__init__(code, message, 409, **params)


class ConfigNotFoundError(AppError, FileNotFoundError):
    def __init__(self, message: str = "配置不存在", code: str = "CONFIG_NOT_FOUND", **params):
        super().__init__(code, message, 404, **params)


class InvalidBaahError(AppError, FileNotFoundError):
    """A folder that is not a usable BAAH install."""

    def __init__(self, message: str = "BAAH 目录无效", code: str = "BAAH_INVALID", **params):
        super().__init__(code, message, 400, **params)

"""The published helper mirrors the embedded introspector used by ngxdocs-python.

Projects may import this module when they need to customize discovery before
passing the resulting JSON model to the TypeScript generator.
"""

import inspect


def public_members(value):
    """Return public members declared by a Python value."""
    return [(name, member) for name, member in inspect.getmembers(value) if not name.startswith("_")]

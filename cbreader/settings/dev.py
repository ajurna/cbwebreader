from .base import CSP_CONNECT_SRC, CSP_SCRIPT_SRC, INSTALLED_APPS, MIDDLEWARE

# Dev-only apps: silk's request profiler and django-extensions (shell_plus, show_urls).
INSTALLED_APPS += ["silk", "django_extensions"]

MIDDLEWARE += [
    'silk.middleware.SilkyMiddleware',
]

SILKY_PYTHON_PROFILER = True

# The webpack devServer serves the bundle and its HMR websocket from this port.
CSP_SCRIPT_SRC = CSP_SCRIPT_SRC + ("localhost:8080",)
CSP_CONNECT_SRC = CSP_CONNECT_SRC + ("ws://localhost:8080/ws",)
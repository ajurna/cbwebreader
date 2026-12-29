import os

# Root conftest loads before pytest-django configures settings, and base.py now
# requires a secret key — give the suite one when no .env provides it.
os.environ.setdefault("DJANGO_SECRET_KEY", "test-secret-key-0123456789abcdef0123456789")

"""Shared pytest setup.

Environment variables are set BEFORE any app module is imported, so
app.config never falls back to real credentials: load_dotenv() does not
override variables that already exist in the process environment.
"""
import os
import tempfile

_TMP_DIR = tempfile.mkdtemp(prefix="markwise-tests-")
os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(_TMP_DIR, "test.db").replace("\\", "/")
os.environ["CLOUDINARY_URL"] = "cloudinary://000000000000000:test-secret@test-cloud"
os.environ["SECRET_KEY"] = "test-secret-key"

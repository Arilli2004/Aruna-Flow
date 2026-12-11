import os
import pytest
from fastapi.testclient import TestClient

os.environ["ARUNA_ENV"] = "test"
os.environ["ARUNA_ENABLE_DEMO_SEED"] = "true"


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_aruna_flow.db"
    os.environ["ARUNA_DATABASE_URL"] = f"sqlite:///{db_file.as_posix()}"

    # Clear cached settings and rebind engine/SessionLocal for clean isolated test DB
    from app.config import get_settings
    from app import database
    from app.api import deps
    from app.main import create_app

    get_settings.cache_clear()
    test_engine = database.create_db_engine(os.environ["ARUNA_DATABASE_URL"])
    database.engine = test_engine
    database.SessionLocal.configure(bind=test_engine)
    deps.auth_rate_limiter.reset()
    deps.public_token_rate_limiter.reset()

    import app.main as main_mod
    main_mod.engine = test_engine

    app = create_app()
    with TestClient(app) as tc:
        yield tc

    test_engine.dispose()

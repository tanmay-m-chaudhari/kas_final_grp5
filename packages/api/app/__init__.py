import os
from flask import Flask
from app.db.models import db


def create_app() -> Flask:
    app = Flask(__name__)
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
        "DATABASE_URL", "sqlite:///mailer.db"
    )
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"pool_pre_ping": True}
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)

    with app.app_context():
        db.create_all()

    from app.routes.mail import bp as mail_bp
    app.register_blueprint(mail_bp)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    return app

from flask import Flask, jsonify, request
from werkzeug.middleware.proxy_fix import ProxyFix

from . import auth, data, db
from .config import Config


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)

    db.init_pool(Config)
    app.register_blueprint(auth.bp)
    app.register_blueprint(data.bp)

    @app.before_request
    def require_json():
        if request.method in ("POST", "PUT") and not request.is_json:
            return jsonify(error="JSON required"), 415

    @app.after_request
    def no_cache(resp):
        resp.headers["Cache-Control"] = "no-store"
        return resp

    @app.get("/api/health")
    def health():
        return jsonify(status="ok")

    @app.errorhandler(404)
    def nf(_):
        return jsonify(error="Not found"), 404

    @app.errorhandler(405)
    def na(_):
        return jsonify(error="Method not allowed"), 405

    @app.errorhandler(413)
    def big(_):
        return jsonify(error="Too large"), 413

    @app.errorhandler(500)
    def err(_):
        return jsonify(error="Server error"), 500

    return app

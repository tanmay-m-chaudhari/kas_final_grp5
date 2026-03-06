from flask import Blueprint, request, jsonify
from marshmallow import ValidationError
from app.db.models import db, EmailJob
from app.models.schemas import SendSchema

bp = Blueprint("mail", __name__, url_prefix="/api/mail")

send_schema = SendSchema()


@bp.post("/send")
def send():
    try:
        body = send_schema.load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "issues": err.messages}), 422

    job = EmailJob(
        recipient=body["recipient"],
        subject=body["subject"],
        template=body["template"],
        payload=body["payload"],
    )
    db.session.add(job)
    db.session.commit()
    return jsonify({"job_id": job.id, "status": "queued"}), 202


@bp.get("/jobs")
def list_jobs():
    page = int(request.args.get("page", 1))
    per_page = min(int(request.args.get("per_page", 20)), 100)
    status_filter = request.args.get("status")
    q = EmailJob.query.order_by(EmailJob.created_at.desc())
    if status_filter:
        q = q.filter_by(status=status_filter)
    paginated = q.paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "data": [j.to_dict() for j in paginated.items],
        "total": paginated.total,
        "page": page,
        "pages": paginated.pages,
    })


@bp.get("/jobs/<int:job_id>")
def get_job(job_id: int):
    job = EmailJob.query.get(job_id)
    if not job:
        return jsonify({"error": "Job not found"}), 404
    return jsonify({"data": job.to_dict()})

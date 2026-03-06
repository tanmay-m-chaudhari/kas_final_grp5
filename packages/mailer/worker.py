import os
import time
from dotenv import load_dotenv

load_dotenv(dotenv_path="../../.env")

from datetime import datetime, timezone
from mailer.services.db import SessionLocal, EmailJob
from mailer.services.smtp import send
from mailer.templates.renderer import render

BATCH_SIZE = int(os.getenv("WORKER_BATCH_SIZE", "10"))
POLL_INTERVAL = int(os.getenv("WORKER_POLL_INTERVAL_SECS", "5"))


def process_batch() -> int:
    session = SessionLocal()
    processed = 0
    try:
        jobs = (
            session.query(EmailJob)
            .filter(EmailJob.status == "pending")
            .limit(BATCH_SIZE)
            .with_for_update(skip_locked=True)
            .all()
        )
        for job in jobs:
            job.status = "processing"
            session.commit()
            try:
                html, text = render(job.template, job.payload or {})
                send(job.recipient, job.subject, html, text)
                job.status = "sent"
                job.sent_at = datetime.now(timezone.utc)
                processed += 1
            except Exception as exc:
                job.status = "failed"
                job.error = str(exc)
            session.commit()
    finally:
        session.close()
    return processed


def run() -> None:
    while True:
        try:
            process_batch()
        except Exception:
            pass
        time.sleep(POLL_INTERVAL)


if __name__ == "__main__":
    run()

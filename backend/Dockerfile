# Build context is the repo root (see docker-compose.yml) so this can
# reach scripts/, config/ and data/ alongside backend/.
FROM python:3.12-slim

WORKDIR /app

COPY backend/pyproject.toml ./backend/pyproject.toml
COPY backend/app ./backend/app
RUN pip install --no-cache-dir -e ./backend

COPY scripts ./scripts
COPY config ./config
COPY data ./data

WORKDIR /app/backend
EXPOSE 8000
CMD ["sh", "-c", "python /app/scripts/seed_demo.py && uvicorn app.main:app --host 0.0.0.0 --port 8000"]

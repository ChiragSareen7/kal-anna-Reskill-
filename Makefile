.PHONY: setup seed dev demo reset test e2e lint audit check

BACKEND_VENV := backend/.venv
PYTHON := $(BACKEND_VENV)/bin/python

setup:
	test -f .env || cp .env.example .env
	python3.12 -m venv $(BACKEND_VENV)
	$(BACKEND_VENV)/bin/pip install -q --upgrade pip
	$(BACKEND_VENV)/bin/pip install -q -e "./backend[dev]"
	cd frontend && npm install
	cd e2e && npm install

seed:
	$(PYTHON) scripts/seed_demo.py

dev:
	( cd backend && . .venv/bin/activate && uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload ) & \
	( cd frontend && npm run dev -- --port 5173 ) & \
	wait

demo: seed
	( cd backend && . .venv/bin/activate && uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload > /tmp/kal_aana_backend.log 2>&1 & )
	( cd frontend && npm run dev -- --port 5173 > /tmp/kal_aana_frontend.log 2>&1 & )
	sleep 2
	python3 -c "import webbrowser; webbrowser.open('http://localhost:5173')"

reset:
	curl -s -X POST http://localhost:8000/api/demo/reset || $(PYTHON) scripts/reset_demo.py

test:
	cd backend && . .venv/bin/activate && python -m pytest tests/ -q
	cd frontend && npx vitest run

e2e:
	cd e2e && npx playwright test

lint:
	cd backend && . .venv/bin/activate && ruff check app && mypy app/core
	cd frontend && npx eslint src && npx prettier --check src

audit:
	cd backend && . .venv/bin/activate && pip-audit || true
	cd frontend && npm audit || true
	test -f .env && echo ".env present (ok, ignored by git)" || echo ".env absent (ok, app should still run)"
	git grep -nE "sk-ant|ANTHROPIC_API_KEY\s*=\s*['\"]?[A-Za-z0-9]" -- . ':!.env.example' || echo "no obvious secrets found"

check: lint test e2e audit

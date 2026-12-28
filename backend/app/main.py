"""Kal Aana backend entry point. Read-mostly FastAPI service: deterministic
reconciliation, scoring, buffer and tax engines behind a thin HTTP layer.
No live external calls happen anywhere in this app (plan rule 2)."""

from __future__ import annotations

import logging
import os

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import (
    activity,
    buyers,
    cfo,
    compliance,
    config_api,
    contracts,
    deductions,
    demo,
    disputes,
    health,
    method,
    notifications,
    quotes,
    reconciliation,
    simulate,
    suppliers,
    uploads,
)
from app.security import SecurityHeadersMiddleware

logger = logging.getLogger("kal_aana")

CORS_ORIGIN = os.environ.get("KAL_AANA_CORS_ORIGIN", "http://localhost:5173")

app = FastAPI(title="Kal Aana API", version="0.1.0")

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[CORS_ORIGIN],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

for router in (
    health,
    config_api,
    buyers,
    uploads,
    reconciliation,
    quotes,
    cfo,
    simulate,
    method,
    demo,
    suppliers,
    activity,
    notifications,
    deductions,
    compliance,
    disputes,
    contracts,
):
    app.include_router(router.router)


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    detail = exc.detail
    body = (
        {"error": detail}
        if isinstance(detail, dict) and "code" in detail
        else {"error": {"code": "ERROR", "message": str(detail), "details": []}}
    )
    return JSONResponse(status_code=exc.status_code, content=body)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "INTERNAL_ERROR", "message": "Something went wrong on our side.", "details": []}},
    )

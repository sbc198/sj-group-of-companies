# SJ GROUP OF COMPANIES — Monorepo & Deployment Guide

## Directory Structure
- `/src` & `/server.ts`: Live full-stack React 19 + TypeScript + Express + Firebase + Gemini AI runtime (port `3000`).
- `/frontend`: Monorepo frontend package configuration and Tailwind v4 branding theme (`#000080` Navy Blue, `#FFD700` Gold, `#FFFFFF` White).
- `/backend`: Python FastAPI service with SQLAlchemy 2.0 relational models (`Users`, `UserProfiles`, `Roles`, `Permissions`, `EmailVerification`, `MobileVerification`, `Employees`, `Categories`, `Products`, `Orders`, `Payments`, `Transactions`, `Refunds`, `Notifications`, `SupportTicket`, `AuditLog`), Scikit-learn fraud/forecasting pipelines, and `pytest` tests.

## Environment Variables (Never Commit Secrets)
- `GEMINI_API_KEY`: Server-side Gemini AI key.
- `SESSION_SECRET`: HMAC signing key (server-side only; falls back to ephemeral random 32-byte key in dev).
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`: PostgreSQL credentials for `/backend`.

## Local & Container Deployment
1. Web & API Server: `npm install && npm run build && npm run start` (serves on port `3000`).
2. FastAPI + PostgreSQL Stack: `docker compose up --build`.
3. Mobile Clients (Flutter Android & iOS): Point Dio/HTTP client to `/api/docs` OpenAPI 3.0 specification and authenticate via `Authorization: Bearer <token>`.

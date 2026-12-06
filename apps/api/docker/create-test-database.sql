-- Runs once, the first time the local Postgres container starts (docker-compose.yml).
-- A separate database for `pnpm test`, so tests never touch your dev content.
CREATE DATABASE portfolio_test OWNER portfolio;

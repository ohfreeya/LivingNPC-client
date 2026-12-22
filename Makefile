.PHONY: dev build up down

dev:
	cd web-client && npm install && npm run dev

build:
	cd web-client && npm install && npm run build

up:
	docker compose up --build

down:
	docker compose down

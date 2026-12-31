# Makefile at repo root

.PHONY: backend-test backend-run backend-ci \
        lab-test lab-build lab-ci \
        fruitful-pin-install fruitful-pin-dev fruitful-pin-test fruitful-pin-build fruitful-pin-ci \
        fruitful-lab-site-install fruitful-lab-site-dev fruitful-lab-site-test fruitful-lab-site-build fruitful-lab-site-ci \
        frontend-test frontend-build frontend-ci \
        test all

backend-test:
	cd backend && uv run pytest -q

backend-run:
	cd backend && uv run uvicorn main:app --host 0.0.0.0 --port $${PORT:-8000}

backend-ci: backend-test

lab-test:
	cd apps/lab && API_BASE_URL=http://localhost:8000 npm test

frontend-test: lab-test

lab-build:
	cd apps/lab && API_BASE_URL=http://localhost:8000 npm run build

frontend-build: lab-build

lab-ci: lab-test lab-build

frontend-ci: lab-ci

# Loopforge design/geometry export chain, in dependency order.
# compile-days-one.mjs writes ENGINE-owned engine/content and is verified by the engine checks, so it is excluded here.
.PHONY: loopforge-design loopforge-design-check
loopforge-design:
	cd apps/lab && node scripts/loopforge-spatial-floor.mjs
	cd apps/lab && node scripts/loopforge-floor-plan.mjs
	cd apps/lab && node scripts/intro-score.mjs
	python3 docs/loopforge/game-design/build_board.py
	python3 docs/loopforge/game-design/level_design_studio.py

loopforge-design-check:
	cd apps/lab && node scripts/loopforge-spatial-floor.mjs --check
	cd apps/lab && node scripts/loopforge-floor-plan.mjs --check
	cd apps/lab && node scripts/intro-score.mjs --check
	python3 docs/loopforge/game-design/level_design_studio.py --check
	node docs/loopforge/game-design/level-design-studio/check.mjs

# Engine verification: format, tests, reproducible Wasm, native/Wasm parity, music, socket.
.PHONY: loopforge-engine-check
loopforge-engine-check:
	cd apps/lab/engine && cargo fmt --check
	cd apps/lab/engine && cargo test --locked --release
	cd apps/lab/engine && bash build.sh
	git diff --exit-code -- apps/lab/public/loopforge-engine/kernel.wasm
	cd apps/lab/engine && node days-parity.cjs
	cd apps/lab/engine && node days-parity.cjs 314 STILETTO
	cd apps/lab/engine && node days-music-test.cjs
	cd apps/lab/engine && node socket-test.cjs

# Host browser verification of the static design board (no Next.js server needed).
# Override these if Playwright/Chromium live elsewhere on the host.
LOOPFORGE_PLAYWRIGHT ?= $(HOME)/.local/share/loopforge-host-browser/node_modules/playwright
PLAYWRIGHT_BROWSERS_PATH ?= $(HOME)/.cache/ms-playwright
.PHONY: loopforge-browser-check
loopforge-browser-check:
	LOOPFORGE_PLAYWRIGHT=$(LOOPFORGE_PLAYWRIGHT) PLAYWRIGHT_BROWSERS_PATH=$(PLAYWRIGHT_BROWSERS_PATH) \
		node docs/loopforge/game-design/level-design-studio/check.browser.mjs

fruitful-pin-install:
	cd apps/fruitful-pin && npm_config_cache=/private/tmp/npm-cache npm_config_logs_dir=/private/tmp/npm-logs npm ci

fruitful-pin-dev:
	cd apps/fruitful-pin && npm_config_cache=/private/tmp/npm-cache npm_config_logs_dir=/private/tmp/npm-logs npm run dev:local

fruitful-pin-test:
	cd apps/fruitful-pin && npm_config_cache=/private/tmp/npm-cache npm_config_logs_dir=/private/tmp/npm-logs npm test

fruitful-pin-build:
	cd apps/fruitful-pin && npm_config_cache=/private/tmp/npm-cache npm_config_logs_dir=/private/tmp/npm-logs npm run build

fruitful-pin-ci: fruitful-pin-test fruitful-pin-build

fruitful-lab-site-install:
	cd apps/fruitful-lab-site && npm_config_cache=/private/tmp/npm-cache npm_config_logs_dir=/private/tmp/npm-logs npm ci

fruitful-lab-site-dev:
	cd apps/fruitful-lab-site && npm_config_cache=/private/tmp/npm-cache npm_config_logs_dir=/private/tmp/npm-logs npm run dev:local

fruitful-lab-site-test:
	cd apps/fruitful-lab-site && npm_config_cache=/private/tmp/npm-cache npm_config_logs_dir=/private/tmp/npm-logs npm test

fruitful-lab-site-build:
	cd apps/fruitful-lab-site && npm_config_cache=/private/tmp/npm-cache npm_config_logs_dir=/private/tmp/npm-logs npm run build

fruitful-lab-site-ci: fruitful-lab-site-test fruitful-lab-site-build

# run both test suites
test: backend-test lab-test fruitful-pin-test fruitful-lab-site-test

# full CI-ish run
all: backend-ci lab-ci fruitful-pin-ci fruitful-lab-site-ci

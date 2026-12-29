import { defineConfig } from '@playwright/test';

export default defineConfig({ testDir: 'testes', testMatch: '*.spec.js', timeout: 20_000, workers: 3, fullyParallel: true, reporter: 'list', use: { actionTimeout: 8000 } });

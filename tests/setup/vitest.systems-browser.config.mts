// Explicit real-browser fixture profile. Missing executable fails; never skips.
import base from './vitest.g1-catalogue.config.mts';
import { defineConfig } from 'vitest/config';
export default defineConfig({...base,test:{...base.test,include:['tests/independent-systems-browser.test.ts'],hookTimeout:120000,testTimeout:120000}});

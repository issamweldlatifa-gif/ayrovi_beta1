import base from './vitest.g1-catalogue.config.mts';
import { defineConfig } from 'vitest/config';
export default defineConfig({...base,test:{...base.test,include:['tests/independent-systems-recovery.test.ts'],hookTimeout:90000,testTimeout:90000}});

// Continuation 02: bounded Stories implementation + unchanged CMS/Hero consumers.
import base from './vitest.systems-operations.config.mts';
import { defineConfig } from 'vitest/config';
export default defineConfig({...base,test:{...base.test,include:[
 'tests/independent-stories.test.ts','tests/story-editorial.test.ts','tests/official-stories.test.ts',
 'tests/social-commerce-feed.test.ts','tests/public-share.test.ts','tests/stories-showcase.test.ts','tests/media-links.test.ts','tests/public-upload-policy.test.ts',
 'tests/hero-slide-drafts.test.ts','tests/hero-slide-drafts-logic.test.ts',
 'tests/hero-carousel.test.ts','tests/hero-carousel-admin-flow.test.ts','tests/hero-palette-fencing.test.ts',
 'tests/catalogue-publications.test.ts','tests/publication-content.test.ts',
],hookTimeout:90000,testTimeout:90000}});

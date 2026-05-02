# Kalig AI Platform

## Overview

A full-stack AI-powered media generation platform similar to Kling AI. Users can generate images, videos, enhance/upscale images, and view their gallery.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/kalig-ai)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI (gpt-image-1 for image generation/enhancement) via Replit AI Integrations

## Features

- **Image Generation**: Text-to-image with styles (Realistic, Cinematic, Cartoon, Anime, Artistic, Portrait)
- **Video Generation**: Text-to-video UI with Kling AI API support (add KLING_API_KEY env var)
- **Image Enhancement**: Unblur, 4K Upscale, Restore, Colorize, Enhance
- **Gallery**: View, filter, delete all generated content with stats

## Routes

- `/` - Home/Landing page
- `/generate/image` - Image generation
- `/generate/video` - Video generation (requires Kling AI API key)
- `/enhance` - Image enhancement
- `/gallery` - User gallery

## Environment Variables

- `AI_INTEGRATIONS_OPENAI_BASE_URL` - OpenAI proxy URL (auto-set by Replit)
- `AI_INTEGRATIONS_OPENAI_API_KEY` - OpenAI API key (auto-set by Replit)
- `DATABASE_URL` - PostgreSQL connection string
- `KLING_API_KEY` - (Optional) Kling AI API key for video generation

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## DB Schema

- `gallery_items` — stores all generated images and videos (type, prompt, style, imageBase64, videoUrl, status, createdAt)

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

# Space Pimp Commander

A persistent, strange, multiplayer frontier civilization sandbox set on Pimpala.

## Current build

The first browser-playable foundation is a stylized Booty Bay frontier scene built with Babylon.js and TypeScript. Walk around with WASD, look with the mouse, hold Shift to run, and press E for the saloon interaction prompt.

This is an early scene scaffold, not the finished art direction or asset library. We prioritize high-quality pre-existing models, demos and procedural systems; see [ASSET_PIPELINE.md](./ASSET_PIPELINE.md).

## Run locally

Requires Node.js 20 or newer.

\`\`\`bash
npm install
npm run dev
\`\`\`

Open the local URL printed by Vite.

For a production build:

\`\`\`bash
npm run build
npm run preview
\`\`\`

## Current technology foundation

- TypeScript + Vite
- Babylon.js
- glTF/GLB asset pipeline
- Babylon Physics V2 / Havok planned for physical gameplay
- Recast Navigation planned for NPC navigation
- SpacetimeDB remains the selected multiplayer/persistence candidate
- Separate MCP-compatible Archon/Demiurge agent service

The world simulation must continue without LLM connectivity.

## Design pillars

- Player identity is an Archon brain slug that can inhabit different hosts.
- Hosts remain persistent people with their own memories, relationships and histories.
- NPCs and factions can be directed by agents but continue ordinary simulation autonomously.
- Pimpala is a living frontier, not a static theme park.
- Reuse excellent existing assets before creating generic replacements.

## Controls

- WASD: move
- Mouse: look
- Shift: run
- E: interact prompt (placeholder)
- Escape: release mouse

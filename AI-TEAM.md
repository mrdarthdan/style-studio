# AI team brief: Style Studio

Three AI tools work on this repo. Claude leads and makes every change; Gemini reviews; a local model (Qwen 3.5 9B) drafts bulk content. Helpers receive this file as context.

## What this app is
A modular creative game for kids: Dress Up, Room Designer, Story Maker, Sticker Book and more studios, with saved looks per account. Web version on vPages and an iOS/iPadOS app on TestFlight for family and friends.

## Roles
- **Claude**: builds features and fixes, runs releases, keeps the Benchwright "Release" chain current.
- **Gemini**: before each TestFlight or App Store release, reviews the codebase and checks App Store readiness, including the rules for apps used by children.
- **Local model**: story prompts, sticker and achievement names, outfit and room item lists. All of it must be suitable for young children.

## What a Gemini release review checks
- Crash risks and lost saves.
- Child safety: no external links, ads, tracking or data collection beyond the saved looks; voice-to-text permission use.
- Works under Guided Access on iPad.
- Content suitable for young children.

## Rules
- Reviews list findings; they never edit the repo.
- Local-model output is checked by Claude before it is committed.

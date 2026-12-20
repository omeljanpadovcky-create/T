# MYSHKA JOB RADAR

GitHub Actions scans for new vacancies every 15 minutes and sends Telegram cards in batches of up to 20 listings per scan. There is no 80/100 relevance cutoff; results are ordered by relevance. Only listings with an explicitly advertised salary or payment rate are sent; unknown salary is excluded.

## Search profile
- Remote paid work that explicitly accepts applicants from Ukraine or a broader eligible region.
- Main roles: Junior / Middle / Senior 3D Artist, 3D Character Artist, Game Asset Artist, Blender Artist, AI 3D Artist and related game-art roles.
- Skills: Blender, Substance 3D Painter, UV, PBR, baking, retopology, Unreal Engine 5, Hunyuan, ChatGPT and Claude.
- English level and seniority are not automatic rejection filters.
- Unpaid, volunteer, commission-only, salary-undisclosed, non-remote and Ukraine-ineligible roles are excluded.
- Sources include international job feeds, DOU, Djinni, Work.ua, Robota.ua, ZipRecruiter, LinkedIn public search, ArtStation Jobs and public Telegram vacancy channels.
- Some sources can return 403 or change their markup; failures are recorded and other sources continue.

## Telegram delivery
Each message is a simple vacancy card with the original listing link, company, location, advertised salary when available, source and a concise requirements summary. Cards have no interactive buttons.

## Applications
The bot may prepare an editable application package when requested. The user reviews and submits manually. The bot never submits applications or emails employers automatically.

## Deployment
GitHub Actions is the primary scheduler. The Vercel API provides the optional dashboard.

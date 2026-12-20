# MYSHKA JOB RADAR — 3D Artist job search

## Search and delivery
- GitHub Actions runs an automated vacancy scan every 15 minutes.
- The bot sends all new listings that pass the hard eligibility checks; there is no 80/100 relevance cutoff. Cards are sorted by relevance and sent in batches of up to 20 per scan, with remaining unseen matches picked up by later scans.
- Primary profile: Junior 3D Artist / Game Character Artist / Game Asset Artist / Blender Artist / AI 3D Artist.
- Skills: Blender, character and game-asset modeling, Substance 3D Painter, UV unwrapping, PBR texturing, baking, retopology, Unreal Engine 5, Hunyuan, ChatGPT and Claude.
- English level and seniority are not automatic rejection filters. The listing's requirements are shown for manual review.
- Hard exclusions: unpaid, volunteer, commission-only, explicitly non-remote roles, and country restrictions that exclude Ukraine. Remote roles must clearly include Ukraine or a broader eligible region such as Europe, EMEA or worldwide.
- Unknown salary is not treated as unpaid; the original listing is provided so compensation can be checked.
- New matches are ranked by relevance. Already delivered vacancies are not resent; deduplication uses canonical vacancy URLs.

## Sources
- International feeds: Arbeitnow, RemoteOK, Remotive, Himalayas and We Work Remotely RSS.
- Job boards: DOU, Djinni, Work.ua, Robota.ua, ZipRecruiter, LinkedIn public search and ArtStation Jobs.
- Public Telegram channel previews: @ingamejob, @ingamejob_art, @young_gamedev, @devjobs, @gamedev_and_tech_vacancy, @devzonegd, @artisthh, @artistsvacancies, @art_job_digital, @Gamedevjobs, @unityjobs_pub, @Game_Dev_jobs and @OpenDigitalJobs.
- Some public sources may return 403 or change their markup. The bot records source failures and continues with sources that respond; it does not bypass access controls.

## Candidate profile
- Name: Omelyan Padovsky; location: Lviv, Ukraine.
- ArtStation: https://www.artstation.com/omelyan_padovsky
- GitHub: https://github.com/omeljanpadovcky-create
- Public CV page: https://omelyan-padovsky-cv.vercel.app
- 15 Blender projects on ArtStation; around five years of graphic-design practice; two years of project-based training at IT Step Academy; Shag Academy design certificate.
- Electronics studies at Ivan Franko National University of Lviv, 2021–2025 (degree completion status is not specified in the profile).

## Telegram delivery and applications
- Telegram cards contain the original vacancy link, company, location, salary when advertised, source and a concise two-sentence requirements summary.
- The bot sends plain vacancy cards without interactive buttons to keep delivery simple and reliable.
- Application packages and cover letters are prepared only when requested. The user reviews all content and submits manually; the bot never emails employers or submits ATS forms automatically.
- Do not invent experience, qualifications, salary, recipient email or employer requirements.

## Secrets
Repository → Settings → Secrets and variables → Actions:
- Required: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- Recommended: `MYSHKA_CONTACT_EMAIL`, `MYSHKA_PHONE`, `MYSHKA_CV_URL`
- Optional: `MYSHKA_CANDIDATE_NAME`, `MYSHKA_PORTFOLIO_URL`, `MYSHKA_PORTFOLIO_3D_URL`, `MYSHKA_PORTFOLIO_GAME_ART_URL`, `MYSHKA_PORTFOLIO_DESIGN_URL`, `MYSHKA_PORTFOLIO_ILLUSTRATION_URL`, `MYSHKA_SALARY_EXPECTATION`

Never commit secret values or send them in chat. Applications remain under the user's control.

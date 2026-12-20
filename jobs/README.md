# MYSHKA JOB RADAR — 3D Artist job search

## Search and delivery
- GitHub Actions runs an automated vacancy scan every 15 minutes.
- Strict pay filter: send ONLY vacancies with a concrete salary, hourly rate, or other explicit payment amount stated in the listing. If compensation is missing or unclear, do not send the vacancy.
- Unpaid, volunteer, commission-only, equity-only and unpaid internship roles are excluded.
- Remote work and eligibility for applicants from Ukraine must be explicit.
- No 80/100 relevance cutoff; positive-scoring matching roles are sorted by relevance.
- Cards are sent in batches of up to 20 per scan; remaining unseen matches are picked up by later scans.
- Primary profile: Junior 3D Artist / Game Character Artist / Game Asset Artist / Blender Artist / AI 3D Artist.
- Skills: Blender, character and game-asset modeling, Substance 3D Painter, UV unwrapping, PBR texturing, baking, retopology, Unreal Engine 5, Hunyuan, ChatGPT and Claude.
- English level and seniority are not automatic rejection filters.
- Already delivered vacancies are not resent; deduplication uses canonical vacancy URLs.

## Sources
- International feeds: Arbeitnow, RemoteOK, Remotive, Himalayas and We Work Remotely RSS.
- Job boards: DOU, Djinni, Work.ua, Robota.ua, ZipRecruiter, LinkedIn public search and ArtStation Jobs.
- Public Telegram channel previews: @ingamejob, @ingamejob_art, @young_gamedev, @devjobs, @gamedev_and_tech_vacancy, @devzonegd, @artisthh, @artistsvacancies, @art_job_digital, @Gamedevjobs, @unityjobs_pub, @Game_Dev_jobs and @OpenDigitalJobs.
- Sources may return 403 or change markup; failures are logged and other sources continue.

## Candidate profile
- Omelyan Padovsky; Lviv, Ukraine.
- ArtStation: https://www.artstation.com/omelyan_padovsky
- GitHub: https://github.com/omeljanpadovcky-create
- 15 Blender projects on ArtStation; around five years of graphic-design practice; two years of project-based training at IT Step Academy; Shag Academy design certificate.
- Electronics studies at Ivan Franko National University of Lviv, 2021–2025 (degree completion status not specified).

## Telegram and applications
- Telegram cards show the advertised salary/rate, company, location, source, two-sentence requirements summary and original link.
- Plain cards without interactive buttons.
- Application packages are prepared only when requested; the user reviews and submits manually. No automatic applications or employer emails.
- Never invent salary, experience, qualifications or employer requirements.

## Secrets
Repository → Settings → Secrets and variables → Actions:
- Required: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- Recommended: `MYSHKA_CONTACT_EMAIL`, `MYSHKA_PHONE`, `MYSHKA_CV_URL`
- Optional: `MYSHKA_CANDIDATE_NAME`, `MYSHKA_PORTFOLIO_URL`, `MYSHKA_PORTFOLIO_3D_URL`, `MYSHKA_PORTFOLIO_GAME_ART_URL`, `MYSHKA_PORTFOLIO_DESIGN_URL`, `MYSHKA_PORTFOLIO_ILLUSTRATION_URL`, `MYSHKA_SALARY_EXPECTATION`

Never commit secret values or send them in chat.

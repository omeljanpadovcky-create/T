export default function handler(req, res) {
  res.status(200).json({
    ok: true,
    app: "ТРЕЙДМИШКА · JOB RADAR",
    version: "1.5.0",
    configured: {
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      deduplication: true,
      cronProtection: Boolean(process.env.CRON_SECRET)
    },
    applicationFlow: {
      packageGeneration: true,
      userApprovalRequired: true,
      externalEmailOrAtsSubmission: false,
      privateDraftsStoredInPublicRepository: false
    },
    schedule: "Vacancy scans every 15 minutes via GitHub Actions; up to 20 new listings per scan",
    delivery: "Plain Telegram vacancy cards with direct links; no interactive buttons",
    duplicateProtection: "Persistent jobs/seen.json state committed by GitHub Actions",
    minimumScore: 1,
    profile: "Remote paid 3D / Blender / Game Character / Game Asset / AI 3D roles · Substance Painter / UV / PBR / baking / retopology / UE5 / Hunyuan · all experience levels · English is not an exclusion filter · Ukraine / Europe / EMEA / worldwide where eligible"
  });
}

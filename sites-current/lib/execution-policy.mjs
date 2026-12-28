/** Recorded deployment architecture, not live task status or proof of a scheduled run. */
export const EXECUTION_POLICY = Object.freeze({
  compute: "Sites Worker",
  storage: "Sites D1",
  providerAccess: "direct-server-to-provider",
  githubRequired: false,
  githubRole: "optional-source-mirror-and-CI",
  dailySchedule: Object.freeze({
    mechanism: "linked-sites-cloud-task",
    timezone: "Europe/Madrid",
    primary: "05:00",
    verificationAndRecovery: "06:00",
    configurationRecordedOn: "2026-11-20",
    declarationOnly: true,
    note: "Enabled state and scheduled-run evidence belong to the linked task history; a fresh edition alone does not prove an automatic run.",
  }),
  updateEndpoint: {method:"POST", path:"/api/data", dailyModeHeader:"X-ABCM-Update-Mode: daily", sharedMinimumIntervalSeconds:900, crossIsolateLeaseSeconds:180},
  readbackEndpoints: ["/api/data", "/api/health"],
});

/** ABCM's archived edition is public and read-only. */
export const ARCHIVE_EXECUTION_POLICY=Object.freeze({
 compute:"Sites Worker",storage:"Sites D1",mode:"historical-archive",archive:true,readOnly:true,providerAccess:"disabled",
 githubRequired:false,githubRole:"optional-source-mirror",
 dailySchedule:Object.freeze({enabled:false,timezone:"Europe/Madrid",primary:null,verificationAndRecovery:null,declarationOnly:true}),
 updateEndpoint:null,readbackEndpoints:["/api/data","/api/bitcoin","/api/health"],
 successor:"https://brangecycle.jimblogic.chatgpt.site"
});

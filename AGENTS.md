# MMO-ROG — engineering rules

Independent medieval MMO strategy; no AZKAR data, credentials or infrastructure. Zero initial budget; no paid services without owner approval. Preserve existing work and document progress in Git.

## Engineering tools
- Graphify: when connected, verify indexed commit against current branch, inspect dependencies, impact and tests before changes. Fall back to source inspection if unavailable; report actual tool use.
- Ponytail full: prefer minimal reliable changes, reuse existing code, remove duplication without weakening security, tests, accessibility or game features. If plugin unavailable apply principles manually.
- Addy Osmani Agent Skills: use all 26 installed skills from https://github.com/addyosmani/agent-skills at commit 702dac3bb2282d8c88c003acb15070e21331cd08 (MIT) into .agents/skills/ preserving supporting files and licenses. Verify source and pinned revision before copying. Load only relevant skills per task.
- Unslop: use the installed skill from https://github.com/heydamir/unslop at commit 86c7e48a902b3ebab404a79489efdf16ae068773 (CC BY 4.0), preserve attribution and supporting files. Use for visual audits and UI polish; preserve original medieval isometric style and prohibition on human/animal imagery.
- Skill installation succeeded via GitHub Actions run 53031564204, commit 381d093784454324e2ed2f948295570241fcac7c. Discover skills in .agents/skills/; read relevant SKILL.md directly if automatic discovery is unavailable. Never execute upstream scripts automatically or expose secrets. No runtime dependencies or deployments solely for skills.

## Game development
- Separate simulation from rendering; design for authoritative multiplayer, never represent bots as real players.
- Prioritize fair play, no paid combat power, no paid random rewards. No images of humans or animals.
- Test affected gameplay, economy, saves, mobile controls and performance; report actual results and limitations. Keep browser client deployable to GitHub Pages; server infrastructure separate.
- Resume from last verified commit; maintain PROGRESS.md with checks and next action. No unrelated repository changes.

## MEDIEVAL MMO · working agreement
- Only Aptisto/MMO-ROG. Read PROGRESS.md, ARCHITECTURE.md, BALANCE.md and the current changes first. Keep instructions and skill attribution intact.
- Use Node 24, TypeScript (erasable syntax), browser Canvas 2D and native controls. Game time enters the simulation explicitly in milliseconds. Never use DOM, network, randomness, local clocks or frame count for domain decisions.
- Add a failing case before a rule change. Check invariants, saved jobs, migration and offline recovery. Test the built client on desktop and a landscape touch viewport, including actual input. Compare screenshots and record measurements with the conditions.
- Maintain Russian copy in the locale, game numbers in configuration, and original art in the renderer. No person or animal imagery, including heraldry. Register licenses and don't add tracking, real payments or hosted dependencies.
- For each playable milestone commit the tested source, changes to rules and checks, known issues and next step. Publish static client output only. Do not mark future MMO functions complete based on a local run.

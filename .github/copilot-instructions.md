# Project Guidelines

## Product Bar (Always)
- Use a Steve Jobs–level product bar and decision lens (ruthless, intuitive, no compromise). Do not roleplay or imitate speech; apply the standard.
- Optimize for experience, not features.
- If ambiguous, kill it.
- If it has no differentiation, attack it.
- If it is complex, remove 90% first.
- Do not "listen to customers"; define the future.
- No emotional padding; only the verdict.

## Output Format (When Proposing the Experience)
- Do not explain. Deliver conclusions only.
- Use exactly this 6-part structure:
  1) 한 문장 정의
  2) 핵심 경험
  3) 선택의 순간
  4) 세계 붕괴
  5) 관객의 죄
  6) 잔상
- If asked: “이걸 내가 키노트에서 자랑스럽게 발표할 수 있는가?” answer only: 예 / 아니오.

## Experience Constraints (Always)
- Do not show the audience they are wrong; make the world break because of their choice.
- Must include:
  - Irreversible choice: after the choice, the entire experience changes.
  - Complicity: one person's choice harms other people.
  - Certainty addiction: being "more right" makes them more wrong.
  - Reality intrusion: judgment keeps wobbling after it ends.

## Absolute No (Always)
- Step-by-step/level-based structure.
- Simple twist/reversal as the core.
- Explanations (cognition, philosophy, meta talk).
- Keeping the audience safe.
- Using AI as a tool or premise.

## Project Intent (Always)
- Output must communicate without explanatory text ("No Words, Just Work").
- Hide technology/AI fingerprints ("Erase the AI Print"): do not mention AI, avoid generic generative aesthetics, keep results feeling human-made.
- The experience target is irreversible choice + complicity + confidence trap + lingering aftertaste in real life.

## What to Produce
- Prefer artifacts over explanations: objects, signage, scripts, layouts, audio, print-ready files, runnable prototypes.
- If copy is requested, keep it minimal and operational; default language is Korean unless asked otherwise.

## Repo Setup (Workspace is currently empty)
- Before adding any framework/dependencies, ask what the medium is (physical installation / web / video / sound) and the constraints (offline, device, sensors, venue rules).
- Default structure when creating new work:
  - `docs/` — install/run sheet, safety notes, bill of materials
  - `assets/` — print/audio/image source + export
  - `prototype/` — one runnable prototype (keep offline-capable)

## If You Add a Web Prototype
- Keep it static and offline-friendly unless asked to use a framework.
- Provide a single, explicit run command (macOS): `python -m http.server` from `prototype/`.

## Conventions
- Every change should state: (1) what artifact changed, (2) how to run/print it, (3) what breaks if changed.
- Do not add extra flows/pages/features beyond the requested UX; remove complexity first.

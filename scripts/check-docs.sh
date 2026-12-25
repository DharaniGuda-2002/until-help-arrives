#!/usr/bin/env bash
# Checks the foundation documentation: required files, links, diagrams, safety wording, template YAML.
# Usage: scripts/check-docs.sh   (run from anywhere; exits non-zero on any failure)
set -u
cd "$(dirname "$0")/.."
fail=0
err() { echo "FAIL: $*"; fail=1; }

required=(
  docs/PRODUCT_BRIEF.md docs/HLD.md docs/LLD.md docs/WORKFLOWS.md docs/DATABASE_DESIGN.md
  docs/API_CONTRACTS.md docs/AI_DESIGN.md docs/OFFLINE_DESIGN.md docs/SAFETY_AND_PRIVACY.md
  docs/TEST_STRATEGY.md docs/TECH_DECISIONS.md docs/adr/README.md
  .github/ISSUE_TEMPLATE/feature.yml .github/ISSUE_TEMPLATE/bug.yml .github/ISSUE_TEMPLATE/workflow.yml
  .github/PULL_REQUEST_TEMPLATE.md
)
for f in "${required[@]}"; do [ -s "$f" ] || err "missing or empty: $f"; done

for f in docs/HLD.md docs/LLD.md docs/WORKFLOWS.md; do
  [ -f "$f" ] && ! grep -q '^```mermaid' "$f" && err "no mermaid diagram: $f"
done

# Product safety constraints must appear verbatim (spec §1 and §12F).
safety_lines=(
  "The app DOES NOT call 911."
  "The app DOES NOT dispatch emergency responders."
  "The app DOES NOT automatically contact emergency services."
  "Do not implement telephone dialer integration or automatic emergency calling."
  "The app must never claim that emergency services have been contacted."
  "Essential emergency instructions must be available offline."
  "Do not present offline information as live or current information."
  "AI cannot override escalation rules."
  "Clarification does not delay emergency guidance."
  "Briefing card contains only user-confirmed facts."
  "Missing facts remain marked unknown."
  "No unreviewed Tavily result becomes an emergency procedure."
)
if [ -f docs/SAFETY_AND_PRIVACY.md ]; then
  for l in "${safety_lines[@]}"; do grep -qF -- "$l" docs/SAFETY_AND_PRIVACY.md || err "safety line missing: $l"; done
fi

# Relative markdown links must resolve (external links and anchors are skipped).
broken=$(find . -name '*.md' -not -path './node_modules/*' -not -path './.git/*' | while IFS= read -r md; do
  dir=$(dirname "$md")
  grep -oE '\]\([^)#[:space:]]+' "$md" | sed 's/^](//' | grep -vE '^(https?:|mailto:)' | while IFS= read -r link; do
    [ -e "$dir/$link" ] || echo "FAIL: broken link in $md -> $link"
  done
done)
[ -n "$broken" ] && { echo "$broken"; fail=1; }

for y in .github/ISSUE_TEMPLATE/*.yml; do
  [ -f "$y" ] || continue
  ruby -ryaml -e 'YAML.load_file(ARGV[0])' "$y" 2>/dev/null || err "invalid YAML: $y"
done

[ $fail -eq 0 ] && echo "OK: docs check passed" || echo "Docs check failed"
exit $fail

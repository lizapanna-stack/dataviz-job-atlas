#!/usr/bin/env bash
# Rebuild the atlas data from the review file and the rev3 source package.
#   build/build_all.sh /path/to/Budapest_NYC_Phase4_1_corrected_rev3/   (the unzipped source package)
# Needs python3 + numpy, node 18+ (npm install inside build/ for d3).
set -euo pipefail
cd "$(dirname "$0")/.."
PKG="${1:?path to the unzipped rev3 source package}"
python3 -I build/apply_audit.py build/inputs/atlas.json build/inputs/audit_v3.json "$PKG" build/atlas_reviewed.json build/classification_audit.csv  # v3 research QA
python3 -I build/prepare.py build/atlas_reviewed.json "$PKG" build/evidence.json  # evidence per posting (-I: package files read as data only)
python3 -I build/graph.py build/atlas_reviewed.json build/graph.json              # job–skill graph + spectral coordinates
node build/layout.mjs build/graph.json build/network.json                         # world positions + bundled routes
python3 build/bundle.py                                                           # site/data/atlas-data.js, CSVs, embedded fonts
echo "done — run: python3 tests/test_atlas.py"

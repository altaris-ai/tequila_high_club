#!/bin/bash
cd /home/runner/workspace

echo "Starting continuous image fix loop..."
echo "This will run discovery once, then process images, restarting on any crash"

# First run discovery to scan IDs 1-10000
echo "=== Phase 1: Discovery ===" | tee -a /tmp/continuous.log
npx tsx server/scripts/discover-brands.ts 2>&1 | tee -a /tmp/discover.log

# Then run image fix in a loop
echo "=== Phase 2: Image Fix ===" | tee -a /tmp/continuous.log
while true; do
  echo "[$(date)] Starting image fix run..." | tee -a /tmp/continuous.log
  npx tsx server/scripts/http-image-fix.ts 2>&1 | tee -a /tmp/imagefix.log
  echo "[$(date)] Script exited, restarting in 10s..." | tee -a /tmp/continuous.log
  sleep 10
done

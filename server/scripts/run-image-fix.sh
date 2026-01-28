#!/bin/bash

# Robust image fix runner - restarts automatically on crash
cd /home/runner/workspace

echo "=== Starting Image Fix Runner ===" | tee -a /tmp/runner.log
echo "Will restart script automatically if it crashes" | tee -a /tmp/runner.log

while true; do
  echo "[$(date)] Starting complete-image-fix.ts..." | tee -a /tmp/runner.log
  
  # Run the script
  npx tsx server/scripts/complete-image-fix.ts 2>&1 | tee -a /tmp/complete.log
  
  EXIT_CODE=$?
  echo "[$(date)] Script exited with code $EXIT_CODE" | tee -a /tmp/runner.log
  
  # Wait before restarting
  echo "[$(date)] Restarting in 10 seconds..." | tee -a /tmp/runner.log
  sleep 10
done

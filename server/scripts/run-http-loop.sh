#!/bin/bash
# Auto-restart wrapper for http-image-fix.ts

cd /home/runner/workspace

echo "=== HTTP Image Fix Auto-Restart Loop ==="
echo "Started at: $(date)"

while true; do
  echo "Starting http-image-fix.ts..."
  npx tsx server/scripts/http-image-fix.ts 2>&1
  EXIT_CODE=$?
  
  echo "Script exited with code $EXIT_CODE at $(date)"
  
  # Check progress
  if [ -f /tmp/http_image_progress.json ]; then
    CURRENT=$(cat /tmp/http_image_progress.json | grep -o '"brandIndex":[0-9]*' | cut -d: -f2)
    FIXED=$(cat /tmp/http_image_progress.json | grep -o '"productsFixed":[0-9]*' | cut -d: -f2)
    echo "Progress: Brand $CURRENT/2158, Fixed: $FIXED"
    
    if [ "$CURRENT" -ge 2158 ]; then
      echo "All brands processed!"
      break
    fi
  fi
  
  echo "Restarting in 5 seconds..."
  sleep 5
done

echo "=== Complete at $(date) ==="

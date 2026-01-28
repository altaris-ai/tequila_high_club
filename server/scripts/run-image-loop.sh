#!/bin/bash

# Run single-brand-fix.ts in a loop with 20 second delays
# This ensures each brand gets a fresh browser instance

cd /home/runner/workspace

echo "=== Image Fix Loop Started ==="
echo "Started at: $(date)"

while true; do
  # Run single brand fix
  npx tsx server/scripts/single-brand-fix.ts 2>&1
  
  # Check if we're done
  if [ $? -ne 0 ]; then
    echo "Script exited with error, waiting and retrying..."
  fi
  
  # Read progress to check if complete
  PROGRESS=$(cat /tmp/single_brand_progress.json 2>/dev/null)
  CURRENT=$(echo $PROGRESS | grep -o '"brandIndex":[0-9]*' | cut -d: -f2)
  
  if [ -n "$CURRENT" ] && [ "$CURRENT" -ge 2158 ]; then
    echo "All brands processed!"
    break
  fi
  
  # Wait 20 seconds between brands
  echo "Waiting 20 seconds..."
  sleep 20
done

echo "=== Complete ==="
echo "Finished at: $(date)"

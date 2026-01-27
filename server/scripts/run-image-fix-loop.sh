#!/bin/bash

echo "Starting continuous image fix loop..."
echo "Press Ctrl+C to stop"

while true; do
  PROGRESS_FILE="/tmp/batch_image_progress.json"
  
  if [ -f "$PROGRESS_FILE" ]; then
    LAST_INDEX=$(cat $PROGRESS_FILE | grep -o '"lastBrandIndex": [0-9]*' | grep -o '[0-9]*')
    echo "Current progress: Brand $LAST_INDEX"
    
    if [ "$LAST_INDEX" -ge 1240 ]; then
      echo "All brands processed! Exiting."
      break
    fi
  fi
  
  echo "Running batch image fix at $(date)..."
  cd /home/runner/workspace
  timeout 300 npx tsx server/scripts/batch-image-fix.ts >> /tmp/batch_fix.log 2>&1
  
  EXIT_CODE=$?
  if [ $EXIT_CODE -eq 124 ]; then
    echo "Script timed out, restarting..."
  elif [ $EXIT_CODE -ne 0 ]; then
    echo "Script exited with code $EXIT_CODE, restarting in 5s..."
    sleep 5
  fi
  
  sleep 2
done

echo "Image fix loop completed!"

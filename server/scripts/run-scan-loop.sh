#!/bin/bash

echo "=== HTTP Image Fix ID Scan Loop ==="
echo "Started at: $(date)"

while true; do
    echo "Starting http-image-fix-scan.ts..."
    cd /home/runner/workspace
    npx tsx server/scripts/http-image-fix-scan.ts 2>&1
    EXIT_CODE=$?
    echo "Script exited with code $EXIT_CODE at $(date)"
    
    # Check if completed successfully
    if [ $EXIT_CODE -eq 0 ]; then
        PROGRESS=$(cat /tmp/scan_progress.json 2>/dev/null | grep -o '"brandId":[0-9]*' | grep -o '[0-9]*')
        if [ "$PROGRESS" -ge 4500 ] 2>/dev/null; then
            echo "All brand IDs scanned! Exiting."
            break
        fi
    fi
    
    echo "Restarting in 5 seconds..."
    sleep 5
done

echo "Done!"

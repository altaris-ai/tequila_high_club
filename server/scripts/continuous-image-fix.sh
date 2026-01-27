#!/bin/bash
LOG_FILE="/tmp/continuous_image_fix.log"
echo "=== Starting Continuous Image Fix ===" > $LOG_FILE
echo "Started at: $(date)" >> $LOG_FILE

while true; do
  echo "" >> $LOG_FILE
  echo "--- Running batch at $(date) ---" >> $LOG_FILE
  
  cd /home/runner/workspace
  npx tsx server/scripts/batch-image-fix.ts >> $LOG_FILE 2>&1
  
  PROGRESS=$(cat /tmp/batch_image_progress.json 2>/dev/null)
  LAST_IDX=$(echo $PROGRESS | grep -o '"lastBrandIndex":[0-9]*' | grep -o '[0-9]*')
  
  TOTAL_BRANDS=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(DISTINCT b.id) FROM brands b JOIN tequilas t ON t.brand_id = b.id WHERE t.image_url IS NULL OR t.image_url = '' OR t.image_url LIKE '%placeholder%' OR t.image_url LIKE '%default%' OR t.image_url LIKE '%unsplash%'" 2>/dev/null | tr -d ' ')
  
  echo "Progress: Brand $LAST_IDX processed" >> $LOG_FILE
  
  REAL_IMAGES=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM tequilas WHERE image_url LIKE '%kuinak.com%'" 2>/dev/null | tr -d ' ')
  echo "Real images so far: $REAL_IMAGES / 9043" >> $LOG_FILE
  
  if [ "$TOTAL_BRANDS" = "0" ] || [ -z "$TOTAL_BRANDS" ]; then
    echo "All brands processed! Exiting." >> $LOG_FILE
    break
  fi
  
  echo "Waiting 10 seconds before next batch..." >> $LOG_FILE
  sleep 10
done

echo "=== Image Fix Complete ===" >> $LOG_FILE
echo "Finished at: $(date)" >> $LOG_FILE

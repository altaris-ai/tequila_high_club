const fs = require('fs');
const path = require('path');

// Test image with "Don Julio" text
const testImageBase64 = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNkYPhfz0AEYBxVSF+FAP5FDvcfRYWgAAAAAElFTkSuQmCC`;

// Send test to API
fetch('http://localhost:5000/api/ocr/google-vision', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    image: testImageBase64
  })
})
.then(res => res.json())
.then(data => {
  console.log('OCR Response:', JSON.stringify(data, null, 2));
})
.catch(err => {
  console.error('Error:', err);
});

import { Client } from '@replit/object-storage';
import { writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';

const client = new Client();

async function downloadFile() {
  const result = await client.downloadAsText('QRScanner.tsx');
  
  if (result.ok) {
    const filePath = 'client/src/pages/QRScanner.tsx';
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, result.value);
    console.log('File downloaded successfully!');
  } else {
    console.error('Download failed:', result.error);
  }
}

downloadFile();

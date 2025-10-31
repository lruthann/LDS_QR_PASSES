
import { Client } from '@replit/object-storage';
import { readFileSync } from 'fs';

const client = new Client();

async function uploadFile() {
  const fileContent = readFileSync('client/src/pages/QRScanner.tsx', 'utf-8');
  const result = await client.uploadFromText('QRScanner.tsx', fileContent);
  
  if (result.ok) {
    console.log('File uploaded successfully!');
  } else {
    console.error('Upload failed:', result.error);
  }
}

uploadFile();

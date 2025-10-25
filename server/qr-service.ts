import QRCode from "qrcode";
import { randomUUID } from "crypto";

export interface QRCodeData {
  code: string;
  dataUrl: string;
}

export class QRService {
  async generateQRCode(passId: string): Promise<QRCodeData> {
    const code = randomUUID();
    const verificationUrl = `${process.env.REPLIT_DEV_DOMAIN || 'http://localhost:5000'}/verify/${code}`;
    
    try {
      const dataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 400,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });
      
      return {
        code,
        dataUrl,
      };
    } catch (error) {
      console.error('QR code generation failed:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  async generateQRCodeBuffer(passId: string, code: string): Promise<Buffer> {
    const verificationUrl = `${process.env.REPLIT_DEV_DOMAIN || 'http://localhost:5000'}/verify/${code}`;
    
    try {
      return await QRCode.toBuffer(verificationUrl, {
        width: 400,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });
    } catch (error) {
      console.error('QR code buffer generation failed:', error);
      throw new Error('Failed to generate QR code buffer');
    }
  }
}

export const qrService = new QRService();

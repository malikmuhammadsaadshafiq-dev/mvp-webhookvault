import crypto from 'crypto';

export function generateChecksum(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function validateHMAC(
  payload: string,
  signature: string,
  secret: string,
  platform: string,
  headers?: Record<string, string>
): boolean {
  try {
    switch (platform) {
      case 'stripe':
        return validateStripe(payload, signature, secret);
      case 'github':
        return validateGitHub(payload, signature, secret);
      case 'shopify':
        return validateShopify(payload, signature, secret);
      case 'custom':
        return validateCustom(payload, signature, secret);
      default:
        return false;
    }
  } catch (error) {
    console.error('HMAC validation error:', error);
    return false;
  }
}

function validateStripe(payload: string, signature: string, secret: string): boolean {
  const elements = signature.split(',');
  const sigHash = elements.find(el => el.startsWith('v1='))?.split('=')[1];
  const timestamp = elements.find(el => el.startsWith('t='))?.split('=')[1];
  
  if (!sigHash || !timestamp) return false;
  
  const now = Math.floor(Date.now() / 1000);
  const timestampNum = parseInt(timestamp);
  if (isNaN(timestampNum) || now - timestampNum > 300) {
    return false;
  }
  
  const signedPayload = timestamp + '.' + payload;
  const expectedSig = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
  
  try {
    return crypto.timingSafeEqual(Buffer.from(sigHash), Buffer.from(expectedSig));
  } catch {
    return false;
  }
}

function validateGitHub(payload: string, signature: string, secret: string): boolean {
  if (!signature.startsWith('sha256=')) return false;
  const sig = signature.replace('sha256=', '');
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

function validateShopify(payload: string, signature: string, secret: string): boolean {
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64');
  return signature === expected;
}

function validateCustom(payload: string, signature: string, secret: string): boolean {
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  
  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function generateUUID(): string {
  return crypto.randomUUID();
}
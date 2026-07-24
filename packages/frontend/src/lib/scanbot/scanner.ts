import { browser } from '$app/environment';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ScanbotSDKType = any;

let sdkInstance: ScanbotSDKType | null = null;

export async function getSdk(): Promise<ScanbotSDKType> {
  if (!browser) throw new Error('getSdk() must only be called in the browser');
  if (sdkInstance) return sdkInstance;

  const ScanbotSDK = (await import('scanbot-web-sdk/ui')).default;
  await ScanbotSDK.initialize({
    licenseKey: import.meta.env.PUBLIC_SCANBOT_LICENSE_KEY ?? '',
    enginePath: '/wasm/',
  });
  sdkInstance = ScanbotSDK;
  return sdkInstance;
}

export async function checkLicense(sdk: ScanbotSDKType): Promise<boolean> {
  try {
    const info = await sdk.getLicenseInfo();
    return info.isValid === true;
  } catch {
    return false;
  }
}

const { notarize } = require('@electron/notarize');
const path = require('path');

exports.default = async function notarizing(context) {
  const { electronPlatformName, appOutDir, appInfo } = context;

  if (electronPlatformName !== 'darwin') {
    console.log('Skipping notarization for non-macOS platform.');
    return;
  }

  const appName = appInfo.productFilename;
  const appPath = path.join(appOutDir, `${appName}.app`);
  const appBundleId = appInfo.appId;

  console.log(`Starting notarization for ${appName} at ${appPath}...`);
  console.log(`Using Apple ID: ${process.env.APPLE_ID}`);
  console.log(`Using Team ID: ${process.env.APPLE_TEAM_ID}`);

  try {
    await notarize({
      appPath: appPath,
      appBundleId: appBundleId,
      teamId: process.env.APPLE_TEAM_ID,
      appleId: process.env.APPLE_ID,
      appleIdPassword: process.env.APPLE_APP_SPECIFIC_PASSWORD,
      tool: 'notarytool',
      verbose: true,
    });

    console.log(`Successfully notarized ${appName}!`);
  } catch (error) {
    console.error(`Notarization failed for ${appName}:`, error);
    throw error;
  }
};
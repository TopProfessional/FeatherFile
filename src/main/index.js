import { app, BrowserWindow, shell, dialog, ipcMain } from 'electron';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import  fsp from 'fs/promises';
import  ExifParser from 'exif-parser';
import { is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { join } from 'path'

const userDataPath = app.getPath('userData');
const configFilePath = path.join(userDataPath, 'config.json');

let downloadPath;

try {
  const config = JSON.parse(fs.readFileSync(configFilePath, 'utf-8'));
  downloadPath = config.downloadPath;
} catch (error) {
  downloadPath = app.getPath('downloads');
}

function createWindow() {

  const mainWindow = new BrowserWindow({
    width: 970,
    height: 755,
    resizable: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
        preload: path.join(__dirname, '../preload/index.js'),
        sandbox: false,
        nodeIntegration: true,
        contextIsolation: true,
    }
  })

  mainWindow.on('will-move', (e) => { mainWindow.setSize(970, 755) });

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('select-files', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'] });
  return canceled ? null : filePaths;
});

ipcMain.handle('select-directory', async (event) => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  if (!result.canceled) {
    downloadPath = result.filePaths[0];
    try {
      fs.writeFileSync(configFilePath, JSON.stringify({ downloadPath }));
    } catch (writeError) {
      console.error("Error writing config file:", writeError);
      return null;
    }
    return downloadPath;
  }
  return null;
});

ipcMain.handle('get-download-path', () => {
  return downloadPath;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

async function isBottomCenterWhite(filePath, threshold = 240, whiteRatioThreshold = 0.9) {
  // 1. Get image metadata to find dimensions
  const metadata = await sharp(filePath).metadata();
  const width = metadata.width;
  const height = metadata.height;

  // Define the target region: 30x30 at the bottom-center
  const regionWidth = 30;
  const regionHeight = 30;

  // Calculate the X coordinate for the center
  let left = Math.floor((width - regionWidth) / 2);
  // Ensure left is not negative (if image is smaller than 30px wide)
  if (left < 0) left = 0;

  // Calculate Y coordinate for the bottom
  let top = height - regionHeight;
  // Ensure top is not negative (if image is shorter than 30px high)
  if (top < 0) top = 0;

  // Adjust region width/height if the image itself is smaller than 30x30
  const extractWidth = Math.min(regionWidth, width);
  const extractHeight = Math.min(regionHeight, height);

  // 2. Extract the region, convert to raw pixel data (RGBA/RGB), and get raw buffer
  const { data, info } = await sharp(filePath)
    .extract({
      left: left,
      top: top,
      width: extractWidth,
      height: extractHeight
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = info.channels; // 3 for RGB, 4 for RGBA
  let whitePixelCount = 0;
  const totalPixels = info.width * info.height;

  // 3. Iterate through pixels to check if they are white
  for (let i = 0; i < data.length; i += channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = channels === 4 ? data[i + 3] : 255;

    // Skip fully transparent pixels if handling PNGs with alpha
    if (a === 0) continue;

    // Check if RGB values are above the white threshold
    if (r >= threshold && g >= threshold && b >= threshold) {
      whitePixelCount++;
    }
  }

  // 4. Calculate ratio and return result
  const whiteRatio = whitePixelCount / totalPixels;
  return whiteRatio >= whiteRatioThreshold;
}

async function processImageWithExif(filePath, width, height, dpi) {
  try {
      const data = await fsp.readFile(filePath);

      const intWidth = /^\d+$/.test(width) ? parseInt(width, 10) : null;
      const intHeight = /^\d+$/.test(height) ? parseInt(height, 10) : null;

      let orientation = 1;

      try {
        const parser = ExifParser.create(data);
        const exifData = parser.parse();

        if (exifData && exifData.tags && exifData.tags.Orientation) {
          orientation = exifData.tags.Orientation;
        }
      } catch (exifError) {
        console.warn('EXIF parsing error:', exifError);
      }

      let adjustedWidth = intWidth;
      let adjustedHeight = intHeight;

      if (orientation >= 5 && orientation <= 8) {
        adjustedWidth = intHeight;
        adjustedHeight = intWidth;
      }

      let density = 300;

      if(dpi !== null){
          density = parseInt(dpi ,10);
      }

      const resizedBuffer = await sharp(data)
        .resize(adjustedWidth, adjustedHeight, {
            fit: 'contain',
            background: { r: 255, g: 255, b: 255 },
            position: await isBottomCenterWhite(filePath) ? 'center' : 'bottom',
        })
        .withMetadata({ density: density })
        .toBuffer();

      return { success: true, buffer: resizedBuffer }; 
  } catch (error) {
      return { success: false, error: error.message };
  }
}

ipcMain.on('rename-and-save', async (event, filePath, newFileName, downloadPath, dimensions) => {
    try {
      const newFilePath = path.join(downloadPath, newFileName);

      if (dimensions.width !== null && dimensions.height !== null && dimensions.width !== '' && dimensions.height !== '') {
        const result = await processImageWithExif(filePath, dimensions.width, dimensions.height, dimensions.dpi);
        if (result.success) {
          await fsp.unlink(newFilePath).catch(() => {});
          await fsp.writeFile(newFilePath, result.buffer); 
          event.reply('rename-and-save-reply', { success: true });
        } else {
          event.reply('rename-and-save-reply', { success: false, error: result.error });
        }
      } else {
        await fsp.copyFile(filePath, newFilePath);
        event.reply('rename-and-save-reply', { success: true });
      }
    } catch (error) {
      event.reply('rename-and-save-reply', { success: false, error: error.message });
    }
});

ipcMain.on('resize-and-save', async (event, filePath, downloadPath, dimensions) => {
  try {
    const newFilePath = path.join(downloadPath, path.basename(filePath));
    const result = await processImageWithExif(filePath, dimensions.width, dimensions.height, dimensions.dpi);
    if (result.success) {
        await fsp.unlink(newFilePath).catch(() => {});
        await fsp.writeFile(newFilePath, result.buffer); 
        event.reply('resize-and-save-reply', { success: true });
    } else {
        event.reply('resize-and-save-reply', { success: false, error: result.error });
    }
  } catch (error) {
    event.reply('resize-and-save-reply', { success: false, error: error.message });
  }

});
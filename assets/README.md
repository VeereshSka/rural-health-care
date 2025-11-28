# Assets Folder

This folder contains application icons and resources for the Electron desktop app.

## Required Icons

For building the desktop application, you need to provide icons in the following formats:

### Windows
- `icon.ico` - Windows icon file (256x256 recommended, can include multiple sizes)

### macOS
- `icon.icns` - macOS icon file (1024x1024 recommended)

### Linux
- `icon.png` - PNG icon file (512x512 or 1024x1024 recommended)

## Creating Icons

You can use tools like:
- [electron-icon-maker](https://www.npmjs.com/package/electron-icon-maker) - `npm install -g electron-icon-maker`
- [png2icons](https://github.com/nickyout/png2icons)
- Online converters like [ConvertICO](https://convertico.com/) or [CloudConvert](https://cloudconvert.com/)

### Quick Setup
1. Create a high-resolution PNG (1024x1024 or larger)
2. Use electron-icon-maker to generate all formats:
   ```bash
   electron-icon-maker --input=icon.png --output=./assets
   ```

## Placeholder
Until you add proper icons, the app will use the default Electron icon.

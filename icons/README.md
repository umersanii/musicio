# Icon Placeholders

The extension requires icon files in the following sizes:
- icon16.png (16x16 pixels)
- icon48.png (48x48 pixels)
- icon128.png (128x128 pixels)

## Creating Icons

You can create icons using any image editor. Here are some options:

### Option 1: Use an online tool
- Go to https://www.favicon-generator.org/
- Upload a music-related image
- Download the generated icons
- Rename them to icon16.png, icon48.png, and icon128.png

### Option 2: Create with GIMP/Photoshop
- Create a simple design with music notes or headphones
- Export in three sizes: 16x16, 48x48, and 128x128
- Save as PNG files

### Option 3: Quick placeholder with ImageMagick

```bash
# Create simple colored squares as placeholders
convert -size 16x16 xc:'#667eea' icon16.png
convert -size 48x48 xc:'#667eea' icon48.png
convert -size 128x128 xc:'#667eea' icon128.png
```

For now, you can use simple colored squares to test the extension, and replace them with proper icons later.

The extension will work without icons, but Edge may show warnings during installation.

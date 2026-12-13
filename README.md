# RageCTRL Generator

Mobile-first poster generator for the 1080×1350 RageCTRL image + Notes caption template.

## Run locally

```powershell
python -m http.server 5173 --bind 0.0.0.0
```

Open `http://localhost:5173` on the computer.

For your phone, keep the computer and phone on the same Wi-Fi, run `ipconfig`, copy the computer's IPv4 address, then open:

```text
http://YOUR-IP:5173
```

Example: `http://192.168.1.23:5173`.

## Publish With GitHub Pages

This repo is ready for GitHub Pages through `.github/workflows/pages.yml`.

1. Create an empty GitHub repository.
2. Push this folder to the repo:

```powershell
git add .
git commit -m "Initial RageCTRL generator"
git branch -M main
git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
git push -u origin main
```

3. In GitHub, open the repo, then go to Settings > Pages.
4. Set Build and deployment > Source to GitHub Actions.
5. Wait for the "Deploy to GitHub Pages" action to finish.

Your phone URL will be:

```text
https://YOUR-USER.github.io/YOUR-REPO/
```

Open that URL on your phone and use Add to Home Screen.

## Phone use

- Upload from gallery or camera.
- Drag the preview to reposition the photo.
- Auto fit caption centers and sizes the caption inside the Notes box by default.
- Turn off Auto fit caption to adjust the text size or move the caption up and down yourself.
- Leave Manual lines on to make Enter/newlines in the text box become real caption lines.
- Adjust zoom and offsets.
- Tap Reset or the small `0` buttons to return positioning values to neutral.
- Tap Save to download the PNG.
- Tap Share on phones that support the Web Share API.

The caption uses `BebasNeue-Regular.ttf` from the provided font package, and the poster uses the provided PNG template as an overlay.
With Markdown green enabled, wrap part of the caption in single/double asterisks or underscores to color it with the RageCTRL green `#05f439`, for example `Aerozen *verde* text`, `Aerozen **verde** text`, or `Aerozen _verde_ text`.
The image layer continues underneath the template fade, so the transition into the Notes card stays smooth.

For home-screen install as a real PWA, GitHub Pages gives you the HTTPS URL Safari and Chrome need.
# 143310928

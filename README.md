# PhoneCheck

Static site for GitHub Pages: `index.html`, `style.css`, `app.js`, legal pages, `404.html`, `robots.txt`, `sitemap.xml`, `ads.txt`, `CNAME`, `.nojekyll`.

## 1. Replace placeholders (one command, run in this folder)
```
grep -rl "yourdomain.com" . | xargs sed -i 's/yourdomain\.com/YOURDOMAIN.COM/g'
grep -rl "ca-pub-XXXXXXXXXXXXXXXX" . | xargs sed -i 's/ca-pub-XXXXXXXXXXXXXXXX/ca-pub-YOURID/g'
sed -i 's/pub-XXXXXXXXXXXXXXXX/pub-YOURID/' ads.txt
```
Then put your two ad unit IDs in `index.html` (`data-ad-slot="0000000000"`). Use a second ID for a second unit or delete one `.ad` block. If you use `www.`, set `CNAME` and every URL to match.

## 2. Publish
1. Push these files to the root of a GitHub repo (branch `main`).
2. Settings > Pages > Deploy from branch > `main` / root. Add your custom domain and tick Enforce HTTPS (needed for camera, mic and location).
3. DNS at your registrar: four `A` records for the apex domain to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; and `CNAME` for `www` to `YOURUSER.github.io`.

## 3. AdSense
1. Add the site in AdSense and verify (the script and `google-adsense-account` tag are already in `index.html`). Confirm `https://YOURDOMAIN.COM/ads.txt` loads.
2. AdSense > Privacy & messaging: publish a GDPR message (EEA, UK, Switzerland) and a US state regulations message. This Google-certified message is required for ads in those regions. Don't replace it with a custom banner.
3. Keep Auto ads off or exclude the legal, contact and 404 pages: ads must not appear on pages with little or no content.
4. Never click your own ads, and don't ask others to.

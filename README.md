# Device Test

Static site for GitHub Pages. 
Live URL: https://devicetest.haldarai.cv 

repo Pages URL : https://sourceium.github.io/DeviceTest/ 
redirects there once the custom domain is set).

## Publish
1. Push everything in this folder to the root of the `sourceium/DeviceTest` repo (branch `main`). Keep `.nojekyll`, `CNAME` and `.well-known/`.
2. Repo Settings > Pages > Deploy from branch > `main` / root. Custom domain: `devicetest.haldarai.cv`. Tick **Enforce HTTPS** when it becomes available (camera, mic and location need HTTPS).
3. DNS for haldarai.cv: add a `CNAME` record, host `devicetest`, value `sourceium.github.io`. (A subdomain uses a CNAME, not A records.) Optional: verify haldarai.cv in your GitHub account settings > Pages to prevent takeover.
4. To preview at the github.io URL before DNS is ready, remove `CNAME` temporarily.

## SEO and social
- Search Console: add URL-prefix property `https://devicetest.haldarai.cv/`, then submit `https://devicetest.haldarai.cv/sitemap.xml`. Bing Webmaster Tools: import from Search Console.
- Check previews after publishing: Facebook Sharing Debugger, LinkedIn Post Inspector, and paste the link into X, WhatsApp, Telegram and Slack. Check structured data with Google's Rich Results Test.
- Share image: `og-image.png` (1200x630). If you add social accounts, add `twitter:site` and `sameAs` links.

## AdSense (placeholders still to fill)
```
grep -rl "ca-pub-XXXXXXXXXXXXXXXX" . | xargs sed -i 's/ca-pub-XXXXXXXXXXXXXXXX/ca-pub-YOURID/g'
sed -i 's/pub-XXXXXXXXXXXXXXXX/pub-YOURID/' ads.txt
```
Set your real ad unit ID in `index.html` (`data-ad-slot="0000000000"`). In AdSense > Privacy & messaging, publish the GDPR (EEA, UK, Switzerland) and US state messages. Keep Auto ads off, or exclude the legal, contact and 404 pages. Never click your own ads.

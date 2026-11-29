# OIM Social Hub

![OIM Social Hub — posting screen](docs/preview-post.png)

Your own Metricool-style poster: drop one video, write one caption, choose a cover, and post to **YouTube, TikTok, Instagram and Facebook** for any of your clients at once.

**Why the quality holds up:** the portal runs on your computer and sends your **original file, byte-for-byte**, to each platform. It never compresses, resizes or re-encodes anything (it even checks the copy it prepares matches your file's size exactly). Each platform still runs its own processing, same as when you upload in their app, but it starts from your full-quality master and not from a scheduler's compressed copy.

---

## ✅ Ocean's to-do list (the only things I can't do for you)

**One-time setup (about 1–2 hours total, mostly waiting on approvals):**

- [ ] **Install Node.js** (LTS) from nodejs.org, if `node -v` doesn't already work.
- [ ] **Put the login relay on your site:** upload the `upload-to-your-website/oauth/` folder to ocean-in-motion.com so that `https://ocean-in-motion.com/oauth/` loads it. TikTok only accepts https login links, and this page passes the login back to the portal on your computer.
- [ ] **Google / YouTube app:** follow section A below → paste the Client ID + Secret into ⚙︎ Settings.
- [ ] **TikTok app:** follow section B → paste the Client Key + Secret.
- [ ] **Meta app (Facebook + Instagram):** follow section C → paste the App ID + Secret.
- [ ] In ⚙︎ Settings, set **Redirect URL** to `https://ocean-in-motion.com/oauth/` (it must match exactly in all three developer apps).
- [ ] **Rename "Client 1/2/3"** in Accounts, then click **Connect** for each platform and sign in with *that client's* login.
- [ ] **Submit the two audits** so posts can be public (see "Before posts can be public" below). Until they're approved, YouTube and TikTok posts arrive as private. Do a test post to each client right away anyway.
- [ ] **Privacy policy + terms pages** on ocean-in-motion.com (TikTok and Meta ask for these URLs). I can write these for you.

---

## Running it

**From GitHub:** clone or download the repo, then run `npm start` in the folder (or use the Start files below). There's nothing to `npm install`.

> This is a local app that runs on your computer. GitHub Pages / Netlify can't run it, because it needs Node to do the uploads. Your keys and client logins are saved in `data/`, which `.gitignore` keeps out of the repo.


- **Windows:** double-click `Start Social Hub (Windows).bat`
- **Mac:** double-click `Start Social Hub (Mac).command` (the first time, right-click → Open)

Your browser opens to `http://localhost:5757`. Keep the black window open while posting. Nothing to install with npm; it only needs Node.

### Posting
1. Drop the video. It's prepared locally while you work on everything else.
2. **Cover:** scrub to a frame and click *Use this frame*, or upload your own image.
3. Write the caption once. You can tweak it per platform if you want.
4. Tap the platform icons for each client (greyed out = not connected yet).
5. **Post.** Progress shows per account, and you'll get a **ding** plus a desktop notification when everything's done, so you can walk away.

### How covers work on each platform (API rules, not portal choices)
| Platform | Frame from video | Your own image |
|---|---|---|
| YouTube | ✅ (sent as the thumbnail) | ✅ (channel must be phone-verified) |
| Facebook | ✅ | ✅ |
| TikTok | ✅ | ❌ TikTok's API only accepts a frame, so the frame you picked is used |
| Instagram | ✅ | ⚠️ Only if the image is at a public web link, so the portal uses your chosen frame. You can change the cover in the IG app afterward |

If you upload a custom image, also pick a frame. TikTok and Instagram will use that frame.

---

## A. Google / YouTube setup
1. Go to console.cloud.google.com → create a project called "OIM Social Hub".
2. **APIs & Services → Library →** enable **YouTube Data API v3**.
3. **OAuth consent screen:** choose External, fill in the app name and your email. Add the scopes `youtube.upload` and `youtube.readonly`.
   - Set **Publishing status → In production**. In "Testing", Google logs you out every 7 days. You'll see a "Google hasn't verified this app" screen when connecting; click *Advanced → Go to app*. That's normal for your own private tool.
4. **Credentials → Create credentials → OAuth client ID → Web application.** Under *Authorized redirect URIs*, add `https://ocean-in-motion.com/oauth/`.
5. Copy the Client ID and Secret into Settings.
6. Each client's channel: when you click Connect, sign in with the Google account that owns or manages that channel, and pick the right channel if it asks.

## B. TikTok setup
1. developers.tiktok.com → *Manage apps → Connect an app*.
2. Add the products **Login Kit** and **Content Posting API**. Turn on **Direct Post**.
3. Scopes: `user.info.basic`, `video.publish`.
4. Login Kit → Redirect URI: `https://ocean-in-motion.com/oauth/`.
5. Fill in the app icon, description, and terms/privacy URLs, then copy the **Client Key** and **Client Secret** into Settings.
6. While unaudited, TikTok only allows a few accounts and posts arrive as "Only me". Submit for audit (below).

## C. Meta setup (Facebook Pages + Instagram)
1. developers.facebook.com → *Create app* → choose the Business type (or the "manage Pages / Instagram content" use cases).
2. Add **Facebook Login for Business**, and under its settings add `https://ocean-in-motion.com/oauth/` to *Valid OAuth Redirect URIs*.
3. Permissions used: `pages_show_list, pages_read_engagement, pages_manage_posts, business_management, instagram_basic, instagram_content_publish`.
4. **App roles → Testers:** add each client's Facebook login, and have them accept the invite at developers.facebook.com/requests. While the app is in Development mode, only people with a role can connect. That's fine for 3 clients and means you don't need App Review.
5. Each client's Instagram must be a **Business or Creator** account **linked to their Facebook Page**. Otherwise the portal shows "IG: not linked".
6. Copy the App ID and App Secret into Settings. One Connect covers both Facebook and Instagram. If a login manages several Pages, choose the right one in Accounts.

> If you're already an admin on a client's Page in your own Facebook, you can connect with your own login and pick their Page from the dropdown.

---

## Before posts can be public (one-time audits)
- **YouTube:** Google locks videos uploaded through any unaudited API project to **private**, and you can't appeal that per video. Submit the *YouTube API Services Audit and Quota Extension* form (support.google.com/youtube/contact/yt_api_form). Ask for more quota on the same form (see limits below).
- **TikTok:** in your app, *Submit for review*. They want a short screen recording of the portal posting a video, plus your privacy/terms URLs. Until approved, posts are "Only me" and you can change them to public in the TikTok app.
- **Meta:** no review is needed as long as every login is a Tester on the app (step C4).

## Limits to know
- **YouTube quota:** 10,000 units a day per Google project. Each upload uses 1,600, so that's **about 6 YouTube uploads a day across all clients** until the audit raises it.
- **Instagram Reels:** 300 MB max, 3 s–15 min. The portal warns you before posting.
- **Facebook Reels:** 30 API posts per Page per 24 h. Vertical videos go up as Reels automatically; change this under Facebook options.
- **TikTok:** about 15 posts per creator per day through any API.

## Getting the most out of each platform's processing
- Export **H.264 MP4, high bitrate (16–25 Mbps for 1080p), 30 fps, 1080×1920** for Reels/TikTok/Shorts.
- For YouTube, uploading at **1440p or 4K** (even upscaled) gets a higher-quality YouTube encode than 1080p.
- Keep the master under 300 MB if it's going to Instagram.

## Screens

| Post | Accounts |
|---|---|
| ![Post](docs/preview-post.png) | ![Accounts](docs/preview-accounts.png) |

## Privacy & files
- Everything lives in the `data/` folder on your computer: your keys, each client's login tokens, and temporary video copies (auto-deleted after 7 days). **Don't share or upload the `data/` folder.**
- The portal only listens on your own computer (`localhost`), so nobody else on your Wi-Fi can open it.
- To move it to another computer, copy the whole folder (including `data/`).

## Troubleshooting
- **"Login expired"** → click Connect again (each login link is good for 15 minutes).
- **YouTube "no refresh token"** → remove the app at myaccount.google.com/permissions, then connect again.
- **Instagram "not linked"** → in the IG app go to *Settings → Account type → Business*, then link it to the client's Facebook Page and click Reconnect.
- **Can't preview the video (iPhone HEVC .mov)** → it still uploads in full quality. Type the cover time in seconds and upload a cover image for YouTube/Facebook.

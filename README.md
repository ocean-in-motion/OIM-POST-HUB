<p align="center"><img src="public/logo.png" width="96" alt="OIM SOCIAL HUB logo"></p>
<h1 align="center">OIM SOCIAL HUB</h1>
<p align="center">Post videos, photos and text to <b>YouTube, TikTok, Instagram, Facebook, LinkedIn, Threads and X</b> for every client, in full original quality.</p>

## Download

| Mac | Windows |
|---|---|
| **[⬇ OIM-SOCIAL-HUB-Mac.zip](https://github.com/ocean-in-motion/OIM-POST-HUB/releases/latest/download/OIM-SOCIAL-HUB-Mac.zip)** | **[⬇ OIM-SOCIAL-HUB-Windows.zip](https://github.com/ocean-in-motion/OIM-POST-HUB/releases/latest/download/OIM-SOCIAL-HUB-Windows.zip)** |
| [Mac setup steps](Mac/README.md) | [Windows setup steps](Windows/README.md) |

Each download has only that computer's files. Use the green **Code** button only if you want the source code; it isn't the app download.

![OIM SOCIAL HUB — Create screen](docs/preview-create.png)

## What it does

- **Keeps your original quality.** Your file goes to every platform byte-for-byte. Nothing gets compressed, resized or re-encoded along the way, which is what makes videos look soft in Metricool.
- **Calm, step-by-step page.** Create post is six short steps (Video, Where to post, Caption, Hashtags, Cover, App settings). One opens at a time; the others fold up into a one-line summary, and you can open any of them whenever you like. Checks only show what needs fixing.
- **One page per client.** Each client has its own tab at the top of Create post, with its own video, caption, hashtags and accounts. A post only ever goes to the client whose tab you're on, so nothing gets mixed up. Each tab keeps its own draft, even after closing the Hub.
- **Turn apps off per client.** If a client doesn't use TikTok (or any app), switch it off under Accounts → "Apps this brand uses." It disappears from that client's page, and you can turn it back on anytime.
- **Each client keeps their own logins**: YouTube, TikTok, Facebook + Instagram, LinkedIn, Threads and X.
- **Video, photos or text.** Pick at the top of step 1. **Photos** (up to 20, posted as a carousel/album) go to Instagram, Facebook, LinkedIn, Threads and X. **Text-only** posts go to Facebook, LinkedIn, Threads and X. YouTube only takes videos, and TikTok photo posts need TikTok's approval first.
- **Photo editor built in.** Click any photo to crop (Square, Portrait 4:5, Story 9:16, Wide), zoom, rotate, flip, adjust brightness/contrast/saturation/warmth, and add text with your choice of font, size, color, bold, italic, underline, alignment, a box behind it and a soft shadow. **Text cards** turn words into an image with a colored background — the way to get real fonts and colors into a post.
- **Bold, italic and underline in captions.** Select words and click a style button. Apps don't allow real formatting in captions, so these use "styled letters" that show up everywhere. Screen readers and search can't read them, so keep them to a few words.
- **Rotation without quality loss.** Rotate a sideways video and the Hub only changes the file's orientation flag, so the video itself is untouched. You can also force **Vertical 9:16** or **Horizontal 16:9**.
- **Covers:** pick a frame from the video, upload your own image, or both, and choose which one each app uses. For example: frame on TikTok and YouTube, image on Instagram and Facebook. TikTok only allows a frame.
- **Hashtags that register.** It cleans up tags (removes spaces and symbols that break links) and follows each app's limits. Instagram allows 5, TikTok shows a 5 cap, and YouTube ignores *all* hashtags if there are more than 60. Save hashtag sets for each client; each tab only shows that client's sets.
- **Live previews** of how the post looks on TikTok, Instagram Reels, YouTube (Shorts or regular) and Facebook (Reel or feed post).
- **Checks** that catch problems before you post: caption length, file size, video length, aspect ratio and hashtag limits.
- **Unlock with your fingerprint** (Windows Hello or Touch ID), with a PIN as the backup. The Hub only answers your own computer, and your keys and account logins are **encrypted** on disk.
- **Calendar**: a month view of scheduled and published posts. Click any post to reschedule it, post it now, or cancel it.
- **Light and dark mode**, a sidebar layout, and a phone-friendly view.
- **iPhone notifications, free.** Get a push notification for each post as it goes **fully live** (which brand, which app, the time, with a tap-through link), when something fails, and a summary when a batch finishes. It uses the free **ntfy** app, so there's no developer license or App Store build. The Hub waits for YouTube and Facebook to finish processing before it says "live."
- **Full emoji picker:** every standard emoji, with search (try "car", "money", "hair"), categories, skin tones and a recently-used row.
- **Paste button** that drops whatever you copied into the caption.
- **Extras:** scheduling, caption templates, a different caption per platform, Instagram collaborators, TikTok privacy and AI-content labels, YouTube category, visibility and tags. Your draft autosaves, and you get a **ding** when posts finish.

![One page per client](docs/preview-client-tabs.png)

| Platform previews | Hashtag rules |
|---|---|
| ![Previews](docs/preview-platforms.png) | ![Hashtags](docs/preview-hashtags.png) |

| Calendar (dark mode) | Fingerprint unlock |
|---|---|
| ![Calendar](docs/preview-dark-calendar.png) | ![Unlock](docs/preview-login.png) |

---

# Step-by-step setup guide

Plan on about an hour. Most of it is filling in forms on Google, TikTok and Meta. The **Setup** tab in the Hub walks through these same steps with copy buttons and checkmarks, so you can follow along there.

![Setup wizard](docs/preview-setup.png)

## Step 1: Install Node.js (one time)
1. Go to **nodejs.org** and download the **LTS** version.
2. Run the installer and click Next until it finishes.
3. To check it worked, open Terminal (Mac) or Command Prompt (Windows), type `node -v` and press Enter. A version number means you're set.

## Step 2: Download the Hub
**From GitHub:** click the green **Code** button, then **Download ZIP**, and unzip it somewhere you'll remember (like `Documents/OIM SOCIAL HUB`).
*(Or, if you use git: `git clone https://github.com/YOUR-USERNAME/oim-social-hub.git`)*

## Step 3: Start it
- **Windows:** double-click **`Start Social Hub (Windows).bat`**
- **Mac:** double-click **`Start Social Hub (Mac).command`**. **The first time only,** macOS blocks it because it was downloaded from the internet. Click **Done**, then go to **System Settings → Privacy & Security**, scroll down, click **Open Anyway**, and double-click the file again. The Hub then clears that flag from all its own files, so you won't see the warning again.
- **Or** open a terminal in the folder and run `npm start`.

Your browser opens to **http://localhost:5757**. Bookmark it.

**The first time, you'll choose a PIN** (4–8 numbers). Right after that, the Hub offers to set up **fingerprint unlock** using Windows Hello (fingerprint, face or your PC's PIN) or Touch ID on a Mac. From then on, the Hub asks for your fingerprint when you open it, and your PIN works as a backup. It **locks itself after 30 minutes of no activity** (it never locks in the middle of preparing or posting a video), or click your name → **Lock** to lock it now. Keep the small black window open while you use it, because closing it stops the Hub.

> Open the Hub at **http://localhost:5757** (not 127.0.0.1). Fingerprint unlock only works on the `localhost` address, and the Hub switches you there automatically.

**Start automatically (recommended), so you never have to open anything:**
- **Mac:** first move the Hub folder into your **home folder** (Finder → Go → Home). macOS blocks background apps in Desktop, Documents and Downloads. Then double-click **`Run at Startup (Mac).command`** once.
- **Windows:** double-click **`Run at Startup (Windows).bat`** once.

After that, the Hub is always running in the background. Just open your **http://localhost:5757** bookmark and unlock with your fingerprint.

**Getting updates:** double-click **`Update Social Hub (Mac).command`** or **`Update Social Hub (Windows).bat`**. It downloads the newest version from GitHub and keeps your PIN, keys, accounts and history. No re-downloading the ZIP, and no security warnings.

**Optional (Windows): start automatically.** Double-click **`Run at Startup (Windows).bat`** once. The Hub will then start quietly every time you sign in to Windows, so scheduled posts go out even if you forget to open it. Run the file again to turn this off.

**Forgot your PIN?** Double-click **`Reset PIN (Windows).bat`** (or the Mac version) in the Hub folder to choose a new one. Then set up your fingerprint again from your name → **Set up fingerprint**.

## Step 4: YouTube (Google Cloud)
1. Go to **console.cloud.google.com → New project**, name it **OIM SOCIAL HUB**, and click Create.
2. Search for **YouTube Data API v3** and click **Enable**.
3. Open **Google Auth Platform** and click **Get started**. Fill in the app name and your email, and choose **External** for the audience.
4. Under **Audience**, click **Publish app**. If you skip this, Google logs your clients out every 7 days.
5. Under **Clients**, click **Create client**, choose **Web application**, and add `http://localhost:5757/auth/callback/` under **Authorized redirect URIs**.
6. Copy the **Client ID** and **Client secret** into **Setup → step 3** and click Save.

When you connect a channel, Google will say *"Google hasn't verified this app."* Click **Advanced → Go to OIM SOCIAL HUB**. That's expected for a private tool.

## Step 5: TikTok
1. Go to **developers.tiktok.com → Manage apps → Connect an app** and name it **OIM SOCIAL HUB**.
2. Add the app icon, category, description, and your **Terms** and **Privacy Policy** links.
3. Click **Add products** and add **Login Kit** and **Content Posting API**. In Content Posting API, turn on **Direct Post**.
4. In Login Kit, choose the **Desktop** platform and add the redirect URI `http://localhost:5757/auth/callback/`.
5. Under Scopes, check that **user.info.basic** and **video.publish** are on.
6. Copy the **Client key** and **Client secret** into **Setup → step 4** and click Save.

## Step 6: Facebook + Instagram (Meta)
1. Go to **developers.facebook.com → Create app**. Name it **OIM SOCIAL HUB** and choose the Page and Instagram content use cases (or the **Business** app type).
2. Leave the app in **Development** mode. Facebook automatically allows the Hub's `localhost` address in Development mode, so there's no redirect link to add.
3. Open **App roles → Roles → Add people → Testers** and add each client's Facebook login. Each client accepts the invite at **developers.facebook.com/requests**.
4. Each client's Instagram must be a **Business or Creator** account that's **linked to their Facebook Page**.
5. Copy the **App ID** and **App secret** (from **App settings → Basic**) into **Setup → step 5** and click Save.
6. If your app has **Facebook Login for Business** in the left menu, open **Configurations → Create configuration**: General, **User access token**, and tick instagram_basic, instagram_content_publish, pages_manage_posts, pages_read_engagement, pages_show_list and business_management. Paste the **Configuration ID** into the same Setup step and click Save.

## Step 6b: LinkedIn, Threads and X (optional)
The **Setup** tab has a step for each with copy buttons.
- **LinkedIn:** a LinkedIn developer app with *Share on LinkedIn* and *Sign In with LinkedIn using OpenID Connect*. Redirect URL: `https://ocean-in-motion.com/auth/relay/`. Posting as a **Company Page** needs LinkedIn to approve the *Community Management API* for the app; until then posts go on your personal profile. LinkedIn logins last 60 days, and the Hub warns you before one runs out.
- **Threads:** add the *Access the Threads API* use case to your Meta app. Photos and videos reach Threads through the brand's Facebook Page, so connect Facebook for that brand too.
- **X:** X has no free plan. Buy credits in the X Developer Console; a post costs about 1.5¢, or 20¢ with a link.

LinkedIn, Threads and X only send logins to a secure (https) address, so they go through a tiny page at `ocean-in-motion.com/auth/relay/` that sends you straight back to your Hub. Nothing is stored there.

## Step 7: Connect your clients
1. Open the **Accounts** tab. Click each client's name to rename it, and click the color dot to pick a color.
2. Click **Connect** for each platform and sign in with **that client's** login.
   Tip: if your browser is signed into a different account, sign out on the login page or use a private window.
3. If one Facebook login manages several Pages, choose the right Page from the dropdown.

## Step 8: iPhone notifications (optional, free)
1. On your iPhone, install the free **ntfy** app from the App Store and allow notifications.
2. In the Hub, go to **Setup → Get notifications on your iPhone** and click **Create my topic**.
3. In ntfy, tap **+** and type the topic name the Hub shows. It's private, like a password.
4. Click **Send a test**. When it pops up on your phone, you're done.

You'll get a notification for every post the Hub makes, whether you posted from your PC, your phone, or a schedule. Each one tells you which brand, which app, and when it went fully live, and tapping it opens the post. You choose which alerts you want: each post live, failures, batch summary, scheduled post starting. The Hub sends them from your PC, so it needs to be running.

![Notifications setup](docs/preview-notifications.png)

## Step 9: Make posts public (submit the approvals)
- **YouTube:** submit the **YouTube API Services Audit and Quota Extension** form at support.google.com/youtube/contact/yt_api_form. Until it's approved, uploads are locked to **private**. You can also ask for more daily quota on the same form.
- **TikTok:** in your TikTok app, click **Submit for review**. They want a short screen recording of the Hub posting a video. Until it's approved, posts arrive as **"Only me"**.
- **Facebook & Instagram:** no review needed, as long as every client login is a **Tester** (step 6.3).

---

# How to post

1. **Create post → Video:** drop in your video. Use **Rotate** if it's sideways, and **Post as** to force vertical or horizontal.
2. **Cover:** scrub to a frame and click **Use this frame**, or upload an image.
3. **Caption:** write it once. Add emojis, insert a saved template, or customize the caption for one platform.
4. **Hashtags:** type them and press Enter, paste a list, or click a saved set. The table shows exactly which tags each app will get. **Click a tag to move it to the front**, because the first ones win where there's a limit.
5. **Where to post:** tap the platform icons for each client. Greyed-out icons aren't connected yet.
6. **Preview & Checks** (right side): flip between the platform tabs and fix anything red.
7. **When:** choose **Post now**, or **Schedule** and pick a date and time.
8. Click **Post**. You'll see progress for each account and hear a ding when it's done. Links to the live posts appear in the **Calendar**. Use its **List** view if you want a plain list.



### Stop or restart the Hub
- **Stop Social Hub (Mac / Windows):** stops the Hub right now, including the background copy. It still starts again the next time you log in.
- **Start Social Hub (Mac / Windows):** starts it again. If Run at Startup is on, it starts the quiet background copy and you can close the window.

### Instagram's size limit
Instagram's publishing API only accepts videos up to 1080×1920 (1920 px wide) and 25 Mbps. When your video is bigger (4K, for example), the Hub makes **one** copy just for Instagram at 1080p and about 23 Mbps, the most Instagram accepts. YouTube, TikTok and Facebook always get your untouched original. The copy uses ffmpeg if it's installed (best quality; on a Mac: `brew install ffmpeg`), otherwise the converter built into macOS.

### Cover rules (these come from each platform's API)
| | Frame from video | Your own image |
|---|---|---|
| YouTube | ✅ | ✅ (channel must be phone-verified) |
| Facebook | ✅ | ✅ |
| TikTok | ✅ | ❌ uses your chosen frame |
| Instagram | ✅ | ✅ (the Hub briefly parks the image on your Page as a hidden photo so Instagram can fetch it, then deletes it) |

### Hashtag rules the Hub follows
| | Limit | What happens |
|---|---|---|
| Instagram | **5** per post, caption and comments combined | Extra tags are left off |
| TikTok | **5** (TikTok shows this cap on many accounts) | Extra tags are left off |
| YouTube | **60** max, or YouTube ignores all of them | The first 3 show above the title. The tags are also added as YouTube keyword tags, and `#Shorts` is added to vertical videos |
| Facebook | No hard cap | All your tags are added |

### Scheduling
Scheduled posts go out **from your computer**, so the computer needs to be on and awake. Turning on **Run at Startup** keeps the Hub running in the background. If the Hub was off, the post goes out as soon as it starts again and is marked "posted late." To change a scheduled post, click it in the **Calendar**: you can pick a new time, post it now, or cancel it.

---

## Limits to know
- **YouTube:** about **6 uploads a day** across all clients (10,000 quota units ÷ 1,600 per upload) until Google raises your quota.
- **Instagram Reels:** 300 MB max, 3 seconds to 15 minutes.
- **Facebook Reels** made through the API: up to 90 seconds. Longer videos post as regular videos automatically.
- **TikTok:** about 15 posts per account per day.

## Best export settings
- **Reels, TikTok and Shorts:** 1080×1920, H.264 MP4, 30 fps, 16–25 Mbps.
- **YouTube:** uploading at 1440p or 4K (even upscaled from 1080p) gets YouTube's higher-quality encode.
- Keep files going to Instagram under 300 MB.

## Privacy & files
- Everything private lives in the **`data/`** folder: your PIN (stored as a secure hash, never as the numbers themselves), your fingerprint key (only its public half; your actual fingerprint never leaves Windows Hello or Touch ID), your developer keys and client logins (**encrypted**), your schedule, your history, and temporary video copies (deleted after 7 days). **`.gitignore` keeps `data/` off GitHub. Never upload it.**
- The encryption key is `data/secret.key`. If you move the Hub to another computer, copy the whole `data/` folder with it.
- The Hub only listens on your own computer (`localhost`), so nobody else on your Wi-Fi can open it.
- To move the Hub to another computer, copy the whole folder, including `data/`.

## Troubleshooting
| Problem | Fix |
|---|---|
| "Login expired" | Click Connect again (login links last 15 minutes) |
| YouTube "no refresh token" | Remove the app at myaccount.google.com/permissions, then connect again |
| Instagram shows "not linked" | In the IG app: Settings → Account type → **Business**, link it to the client's Facebook Page, then click **Reconnect** |
| Video won't preview (iPhone HEVC .mov) | It still uploads in full quality. Type the cover time in seconds |
| "Couldn't reach …" | Check your internet connection and try again |
| A platform says the redirect URI doesn't match | Make sure you pasted exactly `http://localhost:5757/auth/callback/`, including the trailing `/`, and open the Hub at `localhost`, not `127.0.0.1` |

![Accounts](docs/preview-accounts.png)

## Why it runs on your computer (and is free)
The Hub needs a running program to upload your videos. GitHub stores the code but can't run it, and free online hosts erase saved data whenever they restart. Running it on your own computer costs nothing, keeps your logins private, and sends videos straight from your computer to each platform at full quality. If you ever want it online (so it posts while your computer is off), it already supports that: set `PUBLIC_URL`, `HOST=0.0.0.0` and `SECRET_KEY` on a paid host with persistent storage.


## Analytics
The **Analytics** tab shows each brand's followers (with this week's change and a growth line), views, likes and comments for the last 30 days, a chart of views per post, and a sortable list of recent posts across every connected app. It reads the apps directly, so posts you made outside the Hub show up too.
- **YouTube, Instagram, Facebook, Threads:** full stats. After this update, click **Reconnect** once next to Facebook + Instagram and Threads so they allow the stats permissions.
- **TikTok:** needs TikTok to approve the stats permissions first. Then turn on "TikTok stats" in Setup → Connect TikTok and reconnect.
- **X:** reading stats costs X credits, so X only loads when you click **Load X stats**.
- **LinkedIn:** LinkedIn only shares post stats with its approved partner apps.

## Staying logged in
Like Metricool, the Hub renews every login in the background: a minute after it starts, then every 6 hours. YouTube, TikTok, Threads and X renew themselves. Facebook + Instagram's 60-day login is swapped for a fresh one before it runs out. LinkedIn is the exception: LinkedIn makes everyone sign in again every 60 days, so the Hub warns you 10 days ahead. If any login stops working, Accounts shows it in red and your phone gets one notification, before a post fails.

## Tests
`node tests/run.js` runs 40 checks of every posting path (video, photo, text on all 7 apps), the automatic retries, and login renewal. Every app is faked, so nothing is posted. ffmpeg is needed to build the test videos.

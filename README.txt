CAM WOOD WEBSITE + ADMIN PANEL — SETUP GUIDE
============================================

WHAT YOU NEED
- Any web hosting with PHP 8.0 or newer (Hostinger, GoDaddy, Bluehost, any cPanel host).
- No MySQL database is needed. Everything is saved in a small SQLite file that
  the site creates by itself.

INSTALL (about 5 minutes)
1. Unzip this file on your computer.
2. Upload EVERYTHING inside it to your website's main folder (usually "public_html"),
   keeping the folders exactly as they are:
      index.html, collection.html, catalogue.html, product.html, tour.html,
      about.html, contact.html, admin/, api/, css/, img/, js/, README.txt
3. Open  https://your-domain.com/admin/
4. The first time, it asks you to CREATE AN ADMIN PASSWORD. Choose a strong one.
   (Whoever opens /admin/ first sets the password, so do this right after uploading.)
5. Go to Settings and enter your real address, hours, phone and WhatsApp number.
   The website updates instantly.

WEBSITE PAGES
- index.html       Home: showroom fly-through, collection preview, 3D tour teaser
- collection.html  The six door and window families
- catalogue.html   Every design, with filters. Category links: catalogue.html#membrane,
                   #texture, #double, #digital, #glass, #windows
- product.html     One page per design, e.g. product.html#CW-045
- tour.html        3D showroom tour
- about.html       About Cam Wood
- contact.html     Showroom details, map and enquiry form
                   (contact.html#CW-045 opens the form with that design filled in)
Products you add, edit or hide in the admin panel update the catalogue, product
pages and counts everywhere automatically.

USING THE ADMIN PANEL  (https://your-domain.com/admin/)
- Enquiries: every form sent from the website. Call, email or WhatsApp the customer
  with one tap, mark it New / Contacted / Closed, add private notes, delete, or
  download everything as a spreadsheet (CSV, opens in Excel).
- Products: all 183 catalogue designs are already loaded.
    + Add product: code (e.g. CW-122), category, name, details and a photo.
    Edit: change details or replace the photo.
    Hide / Show: take a design off the website without deleting it.
    Remove: delete it permanently.
- Settings: showroom address, hours, phone, WhatsApp, public email,
  an optional email address for new-enquiry alerts, and password change.

FOLDERS THE SITE CREATES BY ITSELF
- data/       the database (camwood.sqlite). Protected from public access.
              BACK THIS UP now and then: it holds all enquiries and product details.
- uploads/    photos you upload from the admin panel.
If you get a "could not save" error, set these folders to writable (permission 755)
in your hosting's File Manager.

EMAIL ALERTS
Put your email in Settings > "Email me new enquiries at". This uses your host's
built-in mail sending. If alerts don't arrive, check your spam folder or ask your
host to enable PHP mail(). Enquiries are always saved in the admin panel either way.

NGINX HOSTS (rare on shared hosting)
The data/ folder is protected by an .htaccess file, which only Apache reads.
On Nginx, add:  location ^~ /data/ { deny all; }
and: location ^~ /uploads/ { location ~ \.php$ { deny all; } }

FORGOT THE ADMIN PASSWORD?
Delete the file data/camwood.sqlite ONLY if you are happy to lose enquiries and
product edits. Otherwise ask your developer to clear the "admin_hash" setting in the
database; the next visit to /admin/ will ask for a new password.

NOTES
- The 3D showroom tour, fonts and smooth scrolling load from public CDNs, so the
  visitor needs an internet connection (normal for any website).
- Opening index.html directly from your computer shows the site, but the form,
  admin and live catalogue only work once it is uploaded to PHP hosting.

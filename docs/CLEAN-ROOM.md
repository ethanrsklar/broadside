# How Broadside was made

Broadside covers the same ground as hosted one-page builders, with Carrd as the main reference for which features matter. It is an independent project. It is not made by, connected to or endorsed by Carrd.

**What was consulted.** Public feature, pricing and documentation pages, read in December 2026, to list what such a builder does.

**What was not used.** No account, source code, stylesheets, scripts, network traffic or exported sites were inspected. No templates, artwork, icons, interface text or screen designs were copied.

**What is original.** The name, interface, file format, renderer, page script, templates, sample copy, generated artwork and patterns were written for this project. Third-party parts are listed in the README and carry their own licenses.

## Features compared

| Area | In Broadside | Different here |
| --- | --- | --- |
| Elements, containers, sections, scroll points, header and footer | Yes | Containers can be nested |
| Backdrop, page box, motion, section transitions | Yes | |
| Phone view with automatic and manual values | Yes | |
| Element styles, fixed IDs, classes, attributes, CSS, events, visibility | Yes | |
| Text formatting, link types, link flags, variables | Yes | Variables do not expand inside embedded code |
| Forms: contact, signup, custom, payment | Yes | Sent through a service you choose. Payment opens a payment link after sending |
| Widgets and embeds | Yes | |
| Icon, share image, meta tags, analytics, language, time zone | Yes | |
| Redirects, site files, sitemap, canonical address, QR code | Yes | Redirects are small forwarding pages |
| Password | Yes | Encrypted in the page, since there is no server |
| Custom domain and HTTPS | Yes | Through GitHub Pages or your host |
| Folders, archive, cloning, custom templates | Yes | Kept in your browser |
| Download | Yes | The zip also opens for editing |
| Sharing and transferring between accounts | By zip or repository | There are no accounts |
| Built-in form email, hosted card fields, CAPTCHA | No | These need a server. A hidden trap field stops simple bots |

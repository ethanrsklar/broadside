# Broadside

A free, open source builder for one-page websites. Design a page in your browser, then download it as a zip or publish it to your own GitHub Pages. There is no account, no server and no paid tier.

**[Open the builder](https://ethanrsklar.github.io/broadside/)**

![The editor](docs/images/editor.png)

## What you can make

- **Eighteen kinds of element.** Text, images, buttons, links, icons, lists, tables, dividers, containers with columns, galleries in five layouts, slideshows, video, audio, timers, forms, embeds, widgets and markers.
- **Sections that act like pages.** Drop a marker and everything below it becomes a section with its own address. Show one at a time with a transition, or stack them all. Headers and footers can stay put or hide in chosen sections.
- **A backdrop.** Color, gradient, image, slideshow or video, with thirteen patterns, blur and a color wash.
- **Motion.** Thirteen effects, on load or on scroll, one item at a time if you like. Visitors who ask their device for less motion see everything at once.
- **A phone version that makes itself.** Sizes, spacing and columns adjust automatically. Switch to phone view to override any single value.
- **Saved styles and one palette.** Reuse a look across elements. Change a color once and it changes everywhere.
- **Forms.** Contact, newsletter signup, custom and payment. Send with Web3Forms, Formspree, Mailchimp, Kit, Buttondown, any web address, your own JavaScript, or the visitor's email app.
- **Variables.** `{{url.name|friend}}` greets someone from the link they followed. `{{form.name}}` uses what they just typed.
- **Widgets.** Stripe, PayPal, Gumroad, Typeform, Calendly, Spotify, SoundCloud, Bandcamp, maps and Facebook.
- **Site settings.** Icon, share image, meta tags, ten analytics services, redirects, extra files, password, custom domain, QR code and sitemap.
- **Fifteen starting designs**, 39 typefaces, 12 palettes and 299 icons. Upload your own fonts, icons and artwork too.
- **A page check** that finds broken links, empty pictures, forms with nowhere to send and secret keys pasted by mistake.

![Starting designs](docs/images/templates.png)

## Getting your site out

**Zip.** Press **Publish > Download zip**. The folder runs on any web host. It also holds the project, so **Open a site** brings it back for editing on any computer.

**GitHub Pages.** Press **Publish** and follow the three steps: make an empty public repository, make a fine-grained access key for that one repository with Contents and Pages set to Read and write, and paste both. Later publishes send only the files that changed. Broadside refuses to write into a repository that holds something else.

Your sites and uploads live in your browser until you do one of these. Clearing site data erases them, so keep a zip.

## Run your own copy

There is no build step. Fork the repository, open **Settings > Pages**, and deploy from the `main` branch, root folder. Any static host works too.

On your own computer, with [Node.js](https://nodejs.org) 22 or newer:

```sh
npm start     # http://localhost:4173
npm test
```

## Writing text

| Type | Get |
| --- | --- |
| `**bold**` `*italic*` `__underline__` `~~strike~~` | Bold, italic, underline, strikethrough |
| `==highlight==` `` `code` `` `x^2^` `H~2~O` | Highlight, code, superscript, subscript |
| `[label](https://example.com)` | A link |
| `[words]{@3}` or `[words]{#ff5500}` | A palette color or any hex color |
| `\|\|hidden\|\|` | Hidden until pressed |
| `\n` and `\s` | A line break and a space that never wraps |

Links can also be `#section`, `section:next`, `scrollpoint:next`, `browser:back`, `browser:top`, `browser:print`, `copy:text`, `clipboard:text`, `file:resume.pdf`, `mailto:`, `tel:` and `sms:`. Add `||blank` to open a new tab, or `||nofollow` and similar for search engines.

Variables: `url.anything`, `client.date`, `client.fulldate`, `client.time`, `client.fulltime`, `client.year`, `client.timestamp` (with `utc_` versions), `form.field`, `form_response.key`, `formID.field`.

## Limits worth knowing

- A static page cannot send email or take card details by itself. Forms and payments go through the service you choose.
- Mailchimp, Kit and Buttondown do not report back to other websites, so the page shows your thank-you message without knowing whether the signup was accepted.
- A password encrypts the page. Pictures and uploads stay separate files, and a public repository lists them. See [SECURITY.md](SECURITY.md).
- Typefaces cover Latin letters. Upload a font for other scripts.
- Uploads are limited to 50 MB each. Use YouTube or Vimeo for long videos.

## How it is built

Plain JavaScript modules, with no framework and no build step. The same renderer draws the canvas, the preview and the finished page.

| Folder | Contents |
| --- | --- |
| `app/` | Dashboard, editor, storage and publishing |
| `shared/` | Element types, renderer, templates, artwork and the site bundler |
| `runtime/` | The CSS and JavaScript that finished sites load |
| `fonts/`, `vendor/` | Typefaces and two small libraries |

To add an element type, describe its fields in `shared/schema.js`, then add its CSS in `shared/css.js` and its HTML in `shared/render.js`. The editor builds the form from the description.

## License

[AGPL-3.0](LICENSE). Sites you make belong to you. Typefaces are under the SIL Open Font License. Icons come from Simple Icons (CC0) and Lucide (ISC), and brand marks belong to their owners. [docs/CLEAN-ROOM.md](docs/CLEAN-ROOM.md) explains how Broadside was made.

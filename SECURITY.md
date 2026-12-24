# Security

**Your GitHub key** is kept in memory, sent only to `api.github.com`, and forgotten when the page closes or reloads. Broadside accepts only fine-grained keys, which can be limited to one repository.

**Code you add** never runs inside the builder. The canvas blocks all scripts. Preview runs in a sandboxed frame that cannot read the builder, your saved sites or your key. The builder's own content security policy allows scripts from its own files only.

**Opened files** are rebuilt field by field. Values of the wrong type are dropped, and text is escaped on output. Custom code in a site you open from someone else still runs in Preview and on the page you publish, so read it first.

**Passwords** encrypt the page and the project file with AES-256-GCM, using a key made from the password with PBKDF2-SHA-256 at 600,000 rounds. Anyone can download the encrypted page and guess offline, so use a long password. Uploads are not encrypted. The site title and the message above the password box are visible.

**Everything on a published page is public**, including form addresses and access keys for form services. Never paste a secret key. The page check warns about Stripe secret keys.

To report a problem, open a private security advisory on the repository.

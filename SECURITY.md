# Security

Token linter runs inside Figma and can read and change the file you open it in. It makes no network calls, and `manifest.json` tells Figma to block them.

It asks for one permission, `teamlibrary`, to list the colour variables in the libraries added to your file. Figma loads them. The plugin only reads them.

To report a security problem, use **Report a vulnerability** on the repository's [Security page](https://github.com/DavidCCoimbra/Figma-Token-Linter/security). Only the maintainer sees it. Please don't open a public issue.

Only the latest release gets fixes.

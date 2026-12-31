---
title: 'Embedded content: who else sees your visitors'
summary: 'A video, a map or a font from someone else’s server can pass a visitor’s data to another company before they click anything. The site’s owner shares the responsibility for that.'
---

# Embedded content: who else sees your visitors

A consent banner looks after the tools we remember. Embedded content is easy to miss, because it looks like part of the page. My starting point was an [article by Matomo](https://matomo.org/blog/2026/12/website-embeds-tracking-responsibility/). Matomo sells its own analytics, so the key claims were checked against other sources. The result is a rule for this site and the tests that enforce it.

## Why it matters

- **Opening the page is enough.** To show an embedded element, the browser connects to its provider's server and reveals at least the IP address. No click is needed.
- **The site's owner is responsible too.** In the [Fashion ID case](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A62017CJ0040), a shop added a “Like” button and its visitors' data went to Facebook. The Court of Justice of the EU held that the shop can be jointly responsible for collecting and passing on that data, although it never saw any of it. It is not responsible for what Facebook does with the data later. Where consent is needed, the site's owner has to ask for it, before the data is passed on.
- **No cookies does not mean no data.** In a [test from October 2026](https://swarmify.com/blog/what-is-youtube-nocookie/), a video in YouTube's privacy-enhanced mode set no cookies. Before anyone pressed play, it had still sent 14 requests to external servers and stored data in the browser. This is a single measurement, made by a company that sells video hosting.
- **Even fonts count.** In 2022 a [court in Munich](https://www.gesetze-bayern.de/Content/Document/Y-300-Z-BECKRS-B-2022-N-612) found that a site had unlawfully passed an IP address to Google by loading fonts from Google's server.

## The rule on this site

- **Nothing from outside.** The site embeds no videos, maps, widgets or fonts from other companies' servers. The only external tools are Google Analytics with Tag Manager, and Mouseflow, each only after the matching consent.
- **Screenshots instead of a live report.** I show my Power BI report as a gallery of images from my own server. The cost is interactivity: you cannot click a filter in it.
- **A link instead of a widget.** LinkedIn and GitHub are plain links. The other site learns about a visitor only when they click.
- **An exception needs a decision.** If an embed is ever needed, a written decision and an entry in the privacy policy come first. Until they consent, visitors will see only a preview from my own server.

## How I enforce it

- **A scan of every page.** With each change, a test opens every page, expands the panels and scrolls to the end. Any connection to another company stops the release.
- **A search for what has not loaded yet.** A video can wait until someone scrolls to it, so a list of connections is not enough. The test also goes through the finished page: frames, scripts, images, fonts and early connection hints.
- **A test of the test.** It is given seven examples, including a video, a map and a tracking pixel, and has to catch every one.
- **Refusal and withdrawal.** A separate test checks that after a refusal, and after consent is withdrawn, the next page connects to nothing but my own domain.
- **A block in the browser.** A security header (CSP) forbids frames, and video and audio from other domains. It works even if someone adds a video in Tag Manager, bypassing the code and the tests.

## What the tests cannot see

- **Changes in Tag Manager.** Its contents live outside the site's code. The block stops a frame or a video, but not a script or a pixel. That is why the connections made after consent have to be checked by hand each time the container is published.
- **Transfers between servers.** The browser shows only what it sends itself. Where the data goes next is described in contracts and in the providers' documentation.
- **The legal assessment.** A test says where the data goes. It does not say whether it may be sent there.

## Check any site in two minutes

1. **Open a private window.** Turn off ad blockers, because they hide what you are looking for.
2. **Start recording the network before you open the site.** In Chrome or Edge, press F12, choose the Network tab and tick “Preserve log”.
3. **Open the site and leave the banner alone.** Scroll to the end and expand whatever you can.
4. **Show other domains only.** In the “More filters” menu, tick “3rd-party requests”. On this site the list is empty. Elsewhere, every entry is another server that has just received an IP address. Check who it belongs to.
5. **Look at the browser's storage.** The Application tab: Cookies, Local storage, Session storage and IndexedDB.
6. **Repeat after refusing, after accepting and after withdrawing.** Reload the page each time. After refusing or withdrawing, it should look as it did at the start, apart from the record of the decision itself.

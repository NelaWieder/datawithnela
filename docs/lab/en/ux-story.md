---
title: 'Every test was green, and the site still had defects'
summary: 'An automated test checks what I ask it to check. These defects came out only when the site was measured and viewed the way a visitor sees it.'
---

# Every test was green, and the site still had defects

## Before and after

| What I checked                                                   | Before              | Now                    |
| :--------------------------------------------------------------- | :------------------ | :--------------------- |
| Width of “Accept” to “Reject” on a phone                         | 2 : 1               | **1 : 1**              |
| Time to show the largest element on a phone (LCP)                | 2.6 s               | **0.9 s**              |
| Page loads with black text on a dark background, Safari’s engine | 25&nbsp;of&nbsp;316 | **0&nbsp;of&nbsp;264** |
| Touch area of small links and toggles                            | under 44 px         | **44 px or more**      |

All figures come from measurements in a test browser before and after each fix.

## The test said “equal”, and “Accept” was twice as wide

Refusing was meant to be as easy as accepting. A test guarded that by comparing the styles of the two buttons in the code. They were identical, so the test was green.

On a phone, though, the buttons were laid out differently, and “Accept all” took up twice the space. A bigger button nudges the answer, and the choice was meant to be equal.

I made the buttons equal and changed the test itself. It now measures them on the screen at five widths, from 320 to 1280 px, in both languages. I ran it on the old version first, to be sure it catches this defect. It did.

> **What it costs me.** On the narrowest phones, the Polish label of “Accept all” wraps onto two lines. I prefer that to an unequal choice.

## The slowest part of the CV was the consent banner

Google measures how long it takes for the largest element on the screen to appear (LCP). On a phone it took 2.6 s, and that element was not my CV but the banner. It was waiting for a script to download and check whether the visitor had already decided.

Now the banner is part of the page and appears with it. A short piece of code, which only reads the stored decision, determines whether to hide it. The same measurement gives 0.9 s.

I also set a limit: a change that makes the largest element appear later than 2.5 s does not pass the tests.

> **What it costs me.** The measurement varies between runs, so the best of three counts. A small slowdown can slip through that way, a large one cannot.

## Black text on a dark background, but only in Safari's engine

The tests used to run in one browser, Chromium. When I also ran them in Firefox and WebKit, the engine of Safari, they revealed a defect no test had shown before: in the dark theme, some of the text stayed black. It affected people who had reduced motion in their system settings. Measured with that setting on, it appeared in 25 of 316 page loads.

The cause was a feature meant for exactly those people. Instead of switching animations off, the site shortened them to a hundredth of a millisecond, and WebKit sometimes got stuck halfway through a colour change. Animations are now simply off. After the fix: 0 of 264.

Today every change is tested in three browsers.

> **What it costs me.** The tests take longer, and Safari's engine is still not the same as a real iPhone.

## I rejected a guideline that spoiled the design

The guideline says at most 75 characters per line, because longer lines are harder to read. I applied it, and half of every wide card was empty. It looked bad.

I compared three variants in screenshots and chose labels on the left with descriptions on the right. The card is filled, and the points can be scanned by name alone.

> **What it costs me.** On a computer, lines run up to about 110 characters, more than the guideline allows.

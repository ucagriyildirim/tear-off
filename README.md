# Tear-off

The flyers from the lamppost, for web pages. People grab a strip, pull, and it tears off. [Try it here](https://ucagriyildirim.github.io/tear-off/)

![A strip being torn off a paper flyer](docs/demo.gif)

Good for contact details, discount codes, invitations, or a lost sock.

## Use it

Copy [`tear-off.js`](tear-off.js) into your project. It is one file with no dependencies.

```html
<script src="tear-off.js"></script>

<tear-off strips="8" label="kim@example.com">
  <h2>You just found a designer</h2>
</tear-off>
```

Whatever you put inside becomes the flyer. Tearing a strip copies its text to the clipboard. A click or the Enter key tears one too.

## Options

| Attribute | What it does |
| --- | --- |
| `strips` | Number of strips, 1 to 20. Default 8. |
| `label` | Text on each strip. |
| `value` | Text to copy, if it should differ from the label. |
| `taken` | Strips that are already gone, such as `3,7`. |
| `nocopy` | Do not copy anything. |
| `quiet` | No tearing sound. |

```css
tear-off {
  --paper: #F7EE57;
  --strip: 160px;                          /* strip length */
  --strip-font: 700 15px/1.2 sans-serif;
  --pad: 26px 24px 20px;                   /* space around your content */
}
```

## Events

| Event | When |
| --- | --- |
| `tear` | A strip comes off. `detail` has `index` and `left`. |
| `take` | Someone lets go of a strip or clicks one. `detail` has `index` and `value`. |
| `empty` | The last strip is gone. |

Call `reset()` to put up a fresh sheet:

```js
flyer.addEventListener('empty', () => flyer.reset());
```

## Good to know

- Each visitor has their own flyer. A strip you tear off is still there for everyone else.
- Copying needs a page served over https or localhost.
- With reduced motion turned on, strips come off without swaying or falling.

## License

MIT. The demo page fonts are under the [SIL Open Font License](fonts/OFL.txt).

Made by Cagri Yildirim.

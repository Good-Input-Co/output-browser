# Look

How Output's tabs, toolbar and menus should look. Web pages keep their own look.

Output follows Itasca, the visual language that Good Input's apps share. It sets
the colors, type, spacing, shapes, motion and icons. It lives in the Kadunce
repository, as
[ITASCA-VISUAL-LANGUAGE.md](https://github.com/Good-Input-Co/kadunce/blob/main/docs/ITASCA-VISUAL-LANGUAGE.md).
This page adds only what is particular to Output.

`profile/chrome/look.css` holds the light and dark colors, and the top of
`profile/chrome/userChrome.css` gives them the names the window uses. Three
Itasca colors come up below:

| Name | Dark | Used for |
| --- | --- | --- |
| Piano | `#141414` | What you're working in |
| Chrome | `#1C1C1C` | Toolbars, one step lighter than Piano |
| Quiet | `#333333` | Thin lines |

## The parts

| Part | How it looks |
| --- | --- |
| **Toolbar and tab row** | On Chrome, with no line between them and the page |
| **Every tab** | 32 px tall, with rounded corners on all four sides. No tab joins its page |
| **The open tab** | The color of the top of its page, or Piano when there's no page color or the setting is off |
| **Other tabs** | A faint light fill |
| **The open tab in an open group** | A 2 px outline in the group's color |
| **A tab's site icon** | Its own colors, unchanged |
| **Toolbar buttons** | Icons with no outline or shadow. Pointing at one shows a rounded background |
| **The address** | A rounded field with a 1 px ring, and 16 px corners |
| **Firefox's pop-up panels** | 12 px corners and a thin Quiet border |
| **The ⋯ menu** | 18 px corners and a thin Quiet border |
| **Site information and site questions** | 18 px corners and no border |

## The tab button

The tab button is Output's icon, in its own colors. It gets no background when
you point at it. Its white front slides aside instead. A faint edge keeps the
white visible on a light toolbar.

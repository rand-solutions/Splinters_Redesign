# Splinters Poster Wall

An Omeka S theme for the [Splinters Interactive Theatre Archive](https://splintersarchive.anu.edu.au/s/splinters/page/home). It replaces the Cozy theme and keeps the site's pages, menu order and content as they are.

It works with Omeka S 4.1 and styles the modules the site uses: Mapping, Faceted Browse, Collecting, Item Carousel Block and Folksonomy.

## Install

Someone with access to the server's files needs to do the first step.

1. Unzip `splinters-theme.zip` into the `themes` folder of the Omeka S installation, so that `themes/splinters/config/theme.ini` exists.
2. In Omeka S, open the site, choose **Theme**, select **Splinters Poster Wall** and save.

To go back, select Cozy in the same place. Nothing in the archive's content changes either way.

## Settings

All settings are under **Theme > Edit theme settings**, and all have defaults for this site.

| Setting | What it does |
| --- | --- |
| Logo | Replaces the site title in the header. |
| Home page posters | IDs of the two items shown beside the welcome text. |
| Section pictures | One item ID for each menu section, in menu order. They appear in the menu and on the home page tiles. |
| Section colors | One color for each menu section. Text turns black or white to stay readable. |
| Footer content | HTML shown in the footer. |

The pages under "Home" in the site's navigation are the menu sections, along with any other top-level pages. Links to private or deleted pages are left out.

If the site had its own arrangement of blocks on item pages, check **Theme > Configure resource pages** after switching.

## Files

- `config/theme.ini`: settings and default item page layout
- `helper/SplintersTheme.php`: sections, colors, pictures and small clean-ups of page content
- `view/`: templates
- `asset/`: styles, menu script and the font

There is no build step.

The `demo/` folder is a separate React version of the design for showing the layout. It is not part of the theme zip.

## Licence

The theme is under the GNU GPL, version 3 (`LICENSE`). Two templates are based on Cozy, by the Roy Rosenzweig Center for History and New Media. The Bricolage Grotesque font is under the SIL Open Font License (`asset/fonts/OFL.txt`).

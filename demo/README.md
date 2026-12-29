# Splinters design demo

A React version of the Poster Wall design, for showing the layout without Omeka S. It holds a copy of the archive's public pages, items and small pictures, and shares `../asset/css/style.css` and the font with the theme, so a style change there changes both.

It is only a demo. The Add Item forms send nothing, search engines are asked not to list it, and PDFs, YouTube videos, Flickr pictures and map tiles load from their own sites.

## Run it

```
npm ci
npm run dev
```

## Publish it

`.github/workflows/azure-static-web-apps-agreeable-mushroom-03c44cd00.yml` publishes to Azure Static Web Apps on every push to `main` that changes the demo or the theme's styles, and gives each such pull request its own preview address. Azure added the repository secret it uses.

## Refresh the content

```
pip install pillow
python3 scripts/import_content.py
```

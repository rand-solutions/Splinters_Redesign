# Splinters design demo

A React version of the Poster Wall design, for showing the layout without Omeka S. It holds a copy of the archive's public pages, items and small pictures, and shares `../asset/css/style.css` and the font with the theme, so a style change there changes both.

It is only a demo. The Add Item forms send nothing, search engines are asked not to list it, and PDFs, YouTube videos, Flickr pictures and map tiles load from their own sites.

## Run it

```
npm ci
npm run dev
```

## Publish it

`.github/workflows/demo.yml` publishes to Azure Static Web Apps on every push to `main` that changes the demo or the theme's styles. It needs one repository secret, `AZURE_STATIC_WEB_APPS_API_TOKEN`, holding the deployment token from the Static Web App's Overview page in the Azure portal.

## Refresh the content

```
pip install pillow
python3 scripts/import_content.py
```

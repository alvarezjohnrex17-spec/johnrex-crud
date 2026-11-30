# Johnrex CRUD

A static contact manager built with HTML, CSS, and JavaScript. Contacts are saved in the current browser using `localStorage`; no PHP server or database is required.

## Deploy with GitHub Pages

1. Upload the project files and the `.github/workflows/pages.yml` workflow to a GitHub repository.
2. In the repository, open **Settings → Pages** and set the source to **GitHub Actions**.
3. Push the files to the `main` branch, or run **Deploy to GitHub Pages** manually from the **Actions** tab.
4. Open the Pages URL shown in the completed workflow.

The workflow publishes `index.html`, `css/`, and `js/`. Contacts are stored per browser and are not shared across devices.

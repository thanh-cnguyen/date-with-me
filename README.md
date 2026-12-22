# date-with-me
This project is to ask my girl out

## Development setup

See [Frontend setup](frontend/README.md) for installation,
environment variables, and local development instructions.

## Hosting

Every push to `main` that touches `frontend/` deploys to GitHub Pages through
`.github/workflows/deploy.yml`. Turn it on once: repo **Settings > Pages >
Source: GitHub Actions**. The link is then
<https://thanh-cnguyen.github.io/date-with-me/>.

If the site moves to another address, update the `og:image` URL in
`frontend/index.html`, or the link preview in Messages loses its picture.

## Progress

- [x] Initialize React + Vite
- [x] Configure Supabase client
- [x] Build seasonal invitation and date/time screens
- [x] Rework as a full-screen mobile experience (sky, seasons, fireworks)
- [x] Add cuisine, budget, and dietary choices
- [x] Let her send the plan back from the share sheet
- [x] Add calendar download
- [ ] Add restaurant selection
- [ ] Save confirmed plans to Supabase

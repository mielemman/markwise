# Markwise Frontend

React single-page application for Markwise, built with Vite, Tailwind CSS v4, Zustand and React Router.

## Scripts

| Command           | Does                                   |
| ----------------- | -------------------------------------- |
| `npm install`     | Install dependencies                   |
| `npm run dev`     | Start the dev server on port 5173      |
| `npm run lint`    | Run ESLint                             |
| `npm run build`   | Production build into `dist/`          |
| `npm run preview` | Serve the production build locally     |

## Configuration

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000/api
```

The value is read at build time; rebuild after changing it.

## Structure

| Folder             | Contents                                                                 |
| ------------------ | ------------------------------------------------------------------------ |
| `src/api/`         | Axios client (token, refresh on 401, error toasts) and API services      |
| `src/pages/`       | Dashboard, Login, Settings, Help, Admin                                  |
| `src/features/`    | classroom, template-builder, scanner, gradebook, assessment              |
| `src/components/`  | Shared UI (`common/`), app shell (`layout/`), auth forms                 |
| `src/store/`       | Zustand stores for auth and app state                                    |
| `src/utils/`       | PDF and CSV export, helpers                                              |
| `src/styles/`      | Design tokens (`variables.css`), mapped to Tailwind in `src/index.css`   |

The template builder files (PreviewBlocks, HiddenCanvas, CanvasArea, DraggableElement, useBuilderState and utils/pdfGenerator.js) must match backend/app/services/coordinate_generator.py, which defines where bubbles are read; change them only with care, and print and grade a test sheet after any change.

See **../docs/DEVELOPMENT_SETUP.md** and **../docs/ARCHITECTURE.md** for more.

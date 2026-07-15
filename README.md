# Markdowntown

Markdowntown is a local-first Markdown file reader built with React and Vite.
Files are read directly in your browser and are not uploaded to a server.

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer
- npm

## Run Locally

Clone or open this repository, then run:

```bash
npm install
npm run dev
```

Open the URL printed by Vite, usually:

```text
http://localhost:5173
```

To make the development server available to other devices on your local
network, run:

```bash
npm run dev -- --host
```

## Build for Production

Create an optimized production build:

```bash
npm run build
```

The generated files are written to `dist/`.

Preview the production build locally:

```bash
npm run preview
```

## Use the Reader

1. Select **Open** in the toolbar and choose a Markdown or text file.
2. Alternatively, drag and drop a supported file anywhere in the window.
3. Use the outline on the left to jump between document headings.
4. Select the **Text** control in the toolbar to change the font size, page
   width, or light/dark appearance.
5. Select the **Print** control to print the document or save it as a PDF.

Supported file extensions:

- `.md`
- `.markdown`
- `.mdown`
- `.mkd`
- `.txt`

GitHub Flavored Markdown is supported, including tables, task lists,
strikethrough, links, and fenced code blocks with syntax highlighting.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Cmd/Ctrl + O` | Open a document |
| `Cmd/Ctrl + B` | Show or hide the outline |
| `Esc` | Close the reading settings menu |

## Local Storage

Recently opened document contents and reading preferences are stored in the
browser's local storage. They remain on the device and can be removed by
clearing site data for Markdowntown.

## Available Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Check the source with ESLint |

## Project Structure

```text
src/
  App.jsx       Reader behavior and interface
  main.jsx      React entry point
  sample.js     Welcome document
  styles.css    Application and Markdown styling
```

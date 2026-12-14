import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Link, RouterProvider, useRouteError, Outlet, ScrollRestoration } from 'react-router'
import '@fontsource-variable/inter'
import '@fontsource-variable/newsreader/standard.css'
import '@fontsource-variable/newsreader/standard-italic.css'
import { api, errorMessage } from './api'
import { Home } from './pages/Home'
import { LibraryPage } from './pages/LibraryPage'
import { TopicPage } from './pages/TopicPage'
import { articleData, topicData } from './data'
import { Header } from './components/Header'
import './styles/tokens.css'
import './styles/base.css'
import './styles/library.css'
import './styles/home.css'

function ErrorPage() {
  const error = useRouteError()
  return <>
    <Header />
    <main className="wrap error-page">
      <h1>Couldn’t open this page</h1>
      <p>{errorMessage(error)}</p>
      <Link className="button" to="/library">Back to library</Link>
    </main>
  </>
}

const editor = async () => ({ Component: (await import('./pages/Editor')).Editor })
const router = createBrowserRouter([{
  ErrorBoundary: ErrorPage,
  HydrateFallback: () => null,
  Component: () => <><Outlet /><ScrollRestoration /></>,
  children: [
    { path: '/articles/:id', loader: articleData, lazy: async () => ({ Component: (await import('./pages/Reader')).Reader }) },
    { path: '/articles/:id/edit', loader: articleData, lazy: editor },
    { path: '/topics/:topicId/new', loader: topicData, lazy: editor },
    { path: '/', Component: Home, loader: api.profilePhoto },
    { path: '/library', Component: LibraryPage, loader: api.library },
    { path: '/topics/:topicId', Component: TopicPage, loader: topicData },
  ],
}])

createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />)

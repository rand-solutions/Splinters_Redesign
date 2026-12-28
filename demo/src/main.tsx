import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration } from 'react-router';
import '../../asset/css/style.css';
import './demo.css';
import { content } from './content';
import { Header } from './Header';
import { Browse, ContentPage, Home, ItemPage, NotFound, Search } from './pages';

function Layout() {
  return (
    <>
      <a id="skipnav" href="#content">Skip to main content</a>
      <Header />
      <main id="content" tabIndex={-1}>
        <Suspense fallback={<div className="wrap page-body" role="status">Loading…</div>}><Outlet /></Suspense>
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <strong>{content.title}</strong>
          <div>Design demo. The live archive is at <a href="https://splintersarchive.anu.edu.au/s/splinters/page/home">splintersarchive.anu.edu.au</a></div>
        </div>
      </footer>
      <ScrollRestoration />
    </>
  );
}

const router = createBrowserRouter([{
  element: <Layout />,
  errorElement: <p className="wrap page-body">Something went wrong. <a href="/">Go to the home page</a>.</p>,
  children: [
    { path: '/', element: <Home /> },
    { path: '/page/home', element: <Home /> },
    { path: '/page/:slug', element: <ContentPage /> },
    { path: '/item/:id', element: <ItemPage /> },
    { path: '/browse', element: <Browse /> },
    { path: '/search', element: <Search /> },
    { path: '*', element: <NotFound /> },
  ],
}]);

createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>);

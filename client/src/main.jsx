import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './design.css';
import './components/public/CompanyPages.css';
import './utils/i18n.js';
import App from './App.jsx';

class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex');
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main role="alert" className="p-10 text-center">
        <h1>This page could not load.</h1>
        <button className="mt-4 underline" onClick={() => window.location.reload()}>Reload page</button>
      </main>
    );
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary><App /></ErrorBoundary>
  </React.StrictMode>
);

import { Component, type ReactNode } from 'react';

import { ERROR_BOUNDARY_STRINGS as S } from './constants';
import styles from './ErrorBoundary.module.css';


/** Keeps one broken page from blanking the whole site. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className={`container ${styles.box}`}>
        <h1 className={styles.title}>{S.title}</h1>
        <p className={styles.body}>{S.body}</p>
        <a className="text-link" href={import.meta.env.BASE_URL}>
          {S.home}
        </a>
      </div>
    );
  }
}

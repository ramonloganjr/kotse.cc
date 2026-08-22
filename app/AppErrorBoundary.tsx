"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportClientError } from "@/lib/infrastructure/observability";

interface Props {
  readonly children: ReactNode;
  /** Called after a caught error so the host can offer a targeted recovery action. */
  readonly onReset?: () => void;
}

interface State {
  readonly error: Error | null;
}

/**
 * Last line of defence for the calculator.
 *
 * The financial domain signals impossible loan configurations by throwing, and a throw that
 * escapes a render unmounts the whole tree. Validation should catch those cases first, but a
 * blank page is never an acceptable outcome for a form the user has been typing into, so this
 * boundary keeps the shell alive and offers a way back.
 */
export class AppErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    reportClientError("render", error);
    if (process.env.NODE_ENV !== "production") console.error(error, info.componentStack);
  }

  private readonly reset = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  override render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="app-error" role="alert">
        <div className="app-error-card">
          <p className="overline">SOMETHING WENT WRONG</p>
          <h1>This estimate could not be displayed</h1>
          <p>
            The last change produced a financing configuration Kotse could not model. Your saved
            scenarios are untouched.
          </p>
          <p className="app-error-detail">{error.message}</p>
          <div className="app-error-actions">
            <button className="filled-button" type="button" onClick={this.reset}>
              Reset the form and continue
            </button>
            <button className="outlined-button" type="button" onClick={() => window.location.reload()}>Reload Kotse</button>
          </div>
        </div>
      </div>
    );
  }
}

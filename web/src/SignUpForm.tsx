import { leaving } from './trial.ts';
/** Sign-in lives on PlugMySite, which sends the visitor back here with the studio open. */
export function SignUpForm() {
  return <div className="flow narrow">
    <p>Sign in or create your account on PlugMySite, then you come straight back.</p>
    <a className="btn main" href="https://plugmysite.com/filmdesk" onClick={leaving}>Sign in or create account</a>
  </div>;
}

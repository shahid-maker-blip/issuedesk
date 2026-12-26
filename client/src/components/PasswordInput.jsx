import { useId, useState } from 'react';

// Password box with a Show/Hide button. isNew is for choosing a new password.
export default function PasswordInput({ label = 'Password', value, onChange, isNew = false }) {
  const id = useId(); // login and register are both on the page, so each box needs its own id
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password-box">
        <input
          id={id} name="password" type={visible ? 'text' : 'password'}
          value={value} onChange={onChange} required
          minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          autoCapitalize="none" spellCheck={false}
        />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {isNew && <small>At least 8 characters</small>}
    </div>
  );
}

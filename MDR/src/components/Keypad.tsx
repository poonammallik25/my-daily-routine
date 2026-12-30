import { IconBackspace } from './Icons';

interface KeypadProps {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function Keypad({ onDigit, onBackspace }: KeypadProps) {
  return (
    <div className="keypad" role="group" aria-label="PIN keypad">
      {KEYS.map((key) => (
        <button key={key} type="button" className="key" onClick={() => onDigit(key)} aria-label={key}>
          {key}
        </button>
      ))}
      <span className="key key-ghost" aria-hidden="true" />
      <button type="button" className="key" onClick={() => onDigit('0')} aria-label="0">
        0
      </button>
      <button type="button" className="key key-icon" onClick={onBackspace} aria-label="Delete last digit">
        <IconBackspace size={22} />
      </button>
    </div>
  );
}

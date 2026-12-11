import { Icon } from "./Icon";

export function Brand() {
  return (
    <div className="brand-lockup">
      <span aria-hidden="true" className="brand-mark">
        <Icon name="book" />
      </span>
      <span className="brand-name">ReadTrack</span>
    </div>
  );
}

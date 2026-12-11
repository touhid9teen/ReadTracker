import { Icon } from "./Icon";
import { ui } from "./ui";

export function Brand() {
  return (
    <div className={ui.brand}>
      <span aria-hidden="true" className={ui.brandMark}>
        <Icon name="book" />
      </span>
      <span className={ui.brandName}>ReadTrack</span>
    </div>
  );
}

import { Icon } from "./Icon";

export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden="true" className="grid size-[38px] place-items-center rounded-xl border border-[rgba(163,139,250,0.25)] text-[#a78bfa] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_5px_20px_rgba(83,65,171,0.12)] [background:linear-gradient(145deg,rgba(111,86,234,0.27),rgba(63,120,230,0.13))] [&_svg]:size-6">
        <Icon name="book" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[15px] font-semibold tracking-[-0.025em]">
          Read<span className="bg-[linear-gradient(90deg,#a78bfa,#60a5fa)] bg-clip-text text-transparent">Track</span>
        </span>
        <span className="text-[9px] text-[#707994]">Read more. Worry less.</span>
      </span>
    </div>
  );
}

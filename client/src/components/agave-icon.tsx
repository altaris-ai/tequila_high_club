import { type SVGProps } from "react";

interface AgaveIconProps extends SVGProps<SVGSVGElement> {
  filled?: boolean;
}

export default function AgaveIcon({ filled = false, className, ...props }: AgaveIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M12 22 C12 22 12 16 12 14" />
      <path d="M12 14 C12 14 8 12 5 14 C5 14 8 10 12 10" />
      <path d="M12 14 C12 14 16 12 19 14 C19 14 16 10 12 10" />
      <path d="M12 10 C12 10 9 7 6 8 C6 8 8 5 12 5" />
      <path d="M12 10 C12 10 15 7 18 8 C18 8 16 5 12 5" />
      <path d="M12 5 C12 5 10 3 8 3.5 C8 3.5 9.5 1.5 12 2" />
      <path d="M12 5 C12 5 14 3 16 3.5 C16 3.5 14.5 1.5 12 2" />
      <path d="M10 22 L14 22" />
    </svg>
  );
}

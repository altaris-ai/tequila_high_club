import { type SVGProps } from "react";

interface AgaveIconProps extends SVGProps<SVGSVGElement> {
  filled?: boolean;
}

export default function AgaveIcon({ filled = false, className, ...props }: AgaveIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0.5 : 2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {/* Center leaf - tall pointed spike */}
      <path d="M32 4 C31 12 30 20 30 28 C30 32 31 36 32 40 C33 36 34 32 34 28 C34 20 33 12 32 4Z" />
      {/* Inner left leaf */}
      <path d="M26 8 C22 14 18 22 17 30 C16 34 17 37 19 39 C21 36 24 32 27 28 C29 24 28 16 26 8Z" />
      {/* Inner right leaf */}
      <path d="M38 8 C42 14 46 22 47 30 C48 34 47 37 45 39 C43 36 40 32 37 28 C35 24 36 16 38 8Z" />
      {/* Mid left leaf */}
      <path d="M18 14 C13 20 8 28 6 36 C5 39 6 42 9 43 C12 40 16 35 20 31 C23 27 22 20 18 14Z" />
      {/* Mid right leaf */}
      <path d="M46 14 C51 20 56 28 58 36 C59 39 58 42 55 43 C52 40 48 35 44 31 C41 27 42 20 46 14Z" />
      {/* Outer left leaf - lowest and widest */}
      <path d="M12 24 C8 30 4 38 3 44 C2 47 4 50 7 50 C11 47 16 42 21 37 C24 34 20 28 12 24Z" />
      {/* Outer right leaf - lowest and widest */}
      <path d="M52 24 C56 30 60 38 61 44 C62 47 60 50 57 50 C53 47 48 42 43 37 C40 34 44 28 52 24Z" />
      {/* Base / stem area */}
      <path d="M25 42 C27 48 29 54 30 60 L34 60 C35 54 37 48 39 42 C37 44 34 45 32 45 C30 45 27 44 25 42Z" />
    </svg>
  );
}

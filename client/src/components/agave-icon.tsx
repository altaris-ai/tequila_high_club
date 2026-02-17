import agaveImg from "@assets/Screenshot_2026-02-18_at_12.39.51_AM_1771346436439.png";

interface AgaveIconProps {
  filled?: boolean;
  className?: string;
}

export default function AgaveIcon({ filled = false, className = "w-6 h-6" }: AgaveIconProps) {
  return (
    <img
      src={agaveImg}
      alt=""
      className={`${className} object-contain ${filled ? 'opacity-100' : 'opacity-40'}`}
      style={filled ? { filter: 'brightness(0) saturate(100%) invert(35%) sepia(85%) saturate(1200%) hue-rotate(340deg) brightness(95%)' } : { filter: 'brightness(0) saturate(100%) invert(45%) sepia(0%) saturate(0%) hue-rotate(0deg)' }}
      draggable={false}
    />
  );
}

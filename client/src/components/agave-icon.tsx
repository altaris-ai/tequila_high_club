import agaveImg from "@assets/agave_icon_1771347064529.png";

interface AgaveIconProps {
  filled?: boolean;
  className?: string;
}

export default function AgaveIcon({ filled = false, className = "w-6 h-6" }: AgaveIconProps) {
  return (
    <img
      src={agaveImg}
      alt=""
      className={`${className} object-contain`}
      style={{
        filter: filled
          ? 'brightness(0) saturate(100%) invert(30%) sepia(90%) saturate(1500%) hue-rotate(345deg) brightness(90%)'
          : 'brightness(0) saturate(100%) invert(60%) sepia(0%) saturate(0%)',
      }}
      draggable={false}
    />
  );
}

import React from "react";

interface UserAvatarProps {
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
}

export default function UserAvatar({ name, size = "md" }: UserAvatarProps) {
  if (!name) return null;

  // 이름의 최대 2글자를 추출합니다 (한글 또는 영문)
  const initial = name.substring(0, 2).toUpperCase();

  // 이름을 기반으로 고유한 해시값을 만들어 항상 동일한 배경색이 나오도록 합니다
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const colors = [
    "bg-red-500", "bg-blue-500", "bg-green-500", "bg-yellow-500", 
    "bg-indigo-500", "bg-purple-500", "bg-pink-500", "bg-teal-500", "bg-orange-500"
  ];
  
  const colorIndex = Math.abs(hash) % colors.length;
  const bgColor = colors[colorIndex];

  const sizeClasses = {
    xs: "w-6 h-6 text-xs",
    sm: "w-8 h-8 text-sm",
    md: "w-12 h-12 text-xl",
    lg: "w-16 h-16 text-3xl"
  };

  return (
    <div 
      className={`${sizeClasses[size]} ${bgColor} text-white rounded-full flex items-center justify-center font-bold shadow-md shrink-0`}
      title={name}
    >
      {initial}
    </div>
  );
}

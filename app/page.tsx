"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";
import Link from "next/link";
import { Tent, Music } from "lucide-react";

export default function LoginPage() {
  const [appMode, setAppMode] = useState<"camping" | "music">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("savedAppMode");
      if (saved === "camping" || saved === "music") return saved as "camping" | "music";
    }
    return "camping";
  });
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [isRemembered, setIsRemembered] = useState(false);
  const [error, setError] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();

  // 페이지 로드 시 저장된 로그인 정보 및 마지막 앱 모드 불러오기
  useEffect(() => {
    setIsMounted(true);
    const savedId = localStorage.getItem("savedId");
    const savedPassword = localStorage.getItem("savedPassword");

    if (savedId && savedPassword) {
      setId(savedId);
      setPassword(savedPassword);
      setIsRemembered(true);
    }
  }, []);

  // 앱 모드가 변경될 때마다 자동 저장
  useEffect(() => {
    localStorage.setItem("savedAppMode", appMode);
  }, [appMode]);

  if (!isMounted) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!id || !password) {
      setError("아이디와 비밀번호를 입력해주세요.");
      return;
    }

    try {
      // 아이디 뒤에 @campingbibeer.com을 자동으로 붙임 (공통 계정 사용)
      const email = `${id}@campingbibeer.com`;
      await signInWithEmailAndPassword(auth, email, password);
      
      // 로그인 성공 시 체크 여부에 따라 정보 저장/삭제
      if (isRemembered) {
        localStorage.setItem("savedId", id);
        localStorage.setItem("savedPassword", password);
      } else {
        localStorage.removeItem("savedId");
        localStorage.removeItem("savedPassword");
      }
      
      // 관리자 계정 체크 및 모드별 라우팅
      if (id === "admin" && password === "12341234") {
        router.push("/admin");
      } else {
        if (appMode === "camping") {
          router.push("/main");
        } else {
          router.push("/music/main");
        }
      }
    } catch (err: any) {
      console.error(err);
      setError("아이디 또는 비밀번호가 일치하지 않습니다.");
    }
  };

  const isCamping = appMode === "camping";

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b ${isCamping ? "from-green-50" : "from-purple-50"} to-white transition-colors duration-500`}>
      <div className="w-full max-w-sm space-y-8 relative">
        
        <div className="flex flex-col items-center text-center">
          {/* 겹치는 아이콘 컨테이너 */}
          <div className="relative w-40 h-16 mb-6">
            {/* 캠핑 아이콘 */}
            <button
              type="button"
              onClick={() => setAppMode("camping")}
              className={`absolute top-0 w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500 ease-in-out cursor-pointer ${
                isCamping 
                  ? "left-12 z-10 bg-green-600 shadow-xl opacity-100 ring-4 ring-white scale-100" 
                  : "left-24 z-0 bg-green-100 opacity-80 hover:opacity-100 hover:scale-95 scale-90"
              }`}
              title="캠핑 앱으로 전환"
            >
              <Tent className={`w-8 h-8 transition-colors ${isCamping ? "text-white" : "text-green-500"}`} />
            </button>

            {/* 음악 아이콘 */}
            <button
              type="button"
              onClick={() => setAppMode("music")}
              className={`absolute top-0 w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500 ease-in-out cursor-pointer ${
                !isCamping 
                  ? "left-12 z-10 bg-purple-600 shadow-xl opacity-100 ring-4 ring-white scale-100" 
                  : "left-24 z-0 bg-purple-100 opacity-80 hover:opacity-100 hover:scale-95 scale-90"
              }`}
              title="음악 레슨 앱으로 전환"
            >
              <Music className={`w-8 h-8 transition-colors ${!isCamping ? "text-white" : "text-purple-500"}`} />
            </button>
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 transition-all">
            {isCamping ? "캠핑 앱 로그인" : "레슨 노트 로그인"}
          </h1>
          <p className="text-gray-500 mt-2 transition-all">
            {isCamping ? "당신의 캠핑 라이프를 시작하세요" : "스마트한 레슨 관리를 시작하세요"}
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6 mt-8">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                아이디
              </label>
              <input
                type="text"
                value={id}
                onChange={(e) => setId(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${isCamping ? "focus:ring-green-500" : "focus:ring-purple-500"}`}
                placeholder="아이디를 입력하세요"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                비밀번호
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${isCamping ? "focus:ring-green-500" : "focus:ring-purple-500"}`}
                placeholder="비밀번호를 입력하세요"
              />
            </div>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="remember"
              checked={isRemembered}
              onChange={(e) => setIsRemembered(e.target.checked)}
              className={`w-4 h-4 rounded border-gray-300 transition-colors ${isCamping ? "text-green-600 focus:ring-green-500" : "text-purple-600 focus:ring-purple-500"}`}
            />
            <label htmlFor="remember" className="ml-2 block text-sm text-gray-700 cursor-pointer">
              로그인 정보 저장
            </label>
          </div>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <div className="space-y-3">
            <button
              type="submit"
              className={`w-full text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg ${
                isCamping 
                  ? "bg-green-600 hover:bg-green-700 active:bg-green-800 shadow-green-200" 
                  : "bg-purple-600 hover:bg-purple-700 active:bg-purple-800 shadow-purple-200"
              }`}
            >
              로그인
            </button>
            <Link href={`/signup?mode=${appMode}`} className="block w-full">
              <button
                type="button"
                className={`w-full bg-white font-semibold py-3.5 rounded-xl border-2 transition-colors ${
                  isCamping
                    ? "text-green-600 border-green-100 hover:bg-green-50 active:bg-green-100"
                    : "text-purple-600 border-purple-100 hover:bg-purple-50 active:bg-purple-100"
                }`}
              >
                회원가입
              </button>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

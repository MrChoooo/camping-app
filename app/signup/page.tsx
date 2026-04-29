"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, collection, query, where, getDocs } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

export default function SignupPage() {
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  
  // 아이디 중복 확인 상태
  const [idStatus, setIdStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  
  // 상태 관리: "form"(입력) -> "success"(성공 화면)
  const [step, setStep] = useState<"form" | "success">("form");
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdown, setCountdown] = useState(3);
  
  const router = useRouter();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCountingDown) return;
    setError("");

    if (idStatus === "taken") {
      setError("이미 사용 중인 아이디입니다. 다른 아이디를 입력해주세요.");
      return;
    }

    if (!id || !name || !password || !passwordConfirm) {
      setError("모든 필드를 입력해주세요.");
      return;
    }

    if (password !== passwordConfirm) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    if (password.length < 6) {
      setError("비밀번호는 6자리 이상이어야 합니다.");
      return;
    }

    try {
      const email = `${id.toLowerCase()}@campingbibeer.com`;
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // 1. 딜레이 제거: Firestore 데이터베이스 저장은 백그라운드에서 비동기로 실행되게 두고, UI는 즉시 카운트다운으로 넘어갑니다.
      setDoc(doc(db, "users", userCredential.user.uid), {
        userId: id.toLowerCase(),
        name: name,
        role: id === "admin" ? "admin" : "user",
        createdAt: new Date().toISOString(),
      }).catch((firestoreErr) => {
        console.warn("Firestore 백그라운드 저장 실패:", firestoreErr);
      });

      // 가입 로직이 완료되었으므로 즉시 버튼 내 카운트다운 시작
      setIsCountingDown(true);
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/email-already-in-use") {
        setError("이미 사용중인 아이디입니다.");
      } else if (err.code === "auth/weak-password") {
        setError("비밀번호는 6자리 이상이어야 합니다.");
      } else {
        setError("회원가입 중 오류가 발생했습니다.");
      }
    }
  };

  // 아이디 중복 확인 로직 (디바운스 적용)
  useEffect(() => {
    if (id.length < 3) {
      setIdStatus("idle");
      return;
    }
    
    const checkDuplicateId = async () => {
      setIdStatus("checking");
      try {
        const q = query(collection(db, "users"), where("userId", "==", id.toLowerCase()));
        const snapshot = await getDocs(q);
        
        if (snapshot.empty) {
          setIdStatus("available");
        } else {
          setIdStatus("taken");
        }
      } catch (error) {
        console.error("중복 확인 오류:", error);
        setIdStatus("idle");
      }
    };

    // 사용자가 입력을 멈추고 0.5초 뒤에 검사 실행 (서버 부하 방지)
    const timer = setTimeout(checkDuplicateId, 500);
    return () => clearTimeout(timer);
  }, [id]);

  // 카운트다운 타이머 로직
  useEffect(() => {
    if (isCountingDown) {
      if (countdown > 0) {
        const timer = setTimeout(() => setCountdown(prev => prev - 1), 1000);
        return () => clearTimeout(timer);
      } else {
        setStep("success"); // 0초가 되면 성공 화면으로 전환
      }
    }
  }, [isCountingDown, countdown]);

  if (step === "success") {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 overflow-hidden relative">
        {/* 종이 폭죽 애니메이션 정의 (3D 회전을 주어 진짜 종이가 떨어지는 것처럼) */}
        <style>{`
          @keyframes fall {
            0% { transform: translateY(-10vh) rotate3d(1, 1, 1, 0deg); opacity: 1; }
            100% { transform: translateY(110vh) rotate3d(1, 1.5, 0.5, 720deg); opacity: 0; }
          }
          .confetti {
            animation: fall linear forwards;
          }
        `}</style>
        
        {/* 3. 이모지 대신 다채로운 색상의 진짜 종이 조각(div)을 뿌립니다 */}
        <div className="absolute inset-0 pointer-events-none flex justify-center overflow-hidden">
          {[...Array(60)].map((_, i) => {
            const colors = ['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-400', 'bg-purple-500', 'bg-pink-500', 'bg-teal-400'];
            const color = colors[Math.floor(Math.random() * colors.length)];
            const isCircle = Math.random() > 0.5;
            return (
              <div 
                key={i} 
                className={`absolute confetti ${color} ${isCircle ? 'rounded-full' : 'rounded-sm'}`}
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `-10%`,
                  width: `${Math.random() * 8 + 6}px`,
                  height: `${Math.random() * 12 + 8}px`,
                  animationDelay: `${Math.random() * 1.5}s`,
                  animationDuration: `${Math.random() * 2 + 2}s`,
                }}
              />
            );
          })}
        </div>

        <div className="relative z-10 flex flex-col items-center text-center space-y-6 animate-in zoom-in duration-500">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-2 animate-bounce">
            <CheckCircle2 className="w-12 h-12 text-green-600" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-gray-900">환영합니다!</h1>
            <p className="text-gray-500">성공적으로 캠핑 앱에 가입되었습니다.</p>
          </div>

          <button
            onClick={() => router.push("/")}
            className="mt-8 w-full max-w-xs bg-green-600 text-white font-semibold py-4 rounded-xl hover:bg-green-700 active:bg-green-800 transition-all shadow-lg shadow-green-200 z-20"
          >
            홈으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  // 초기 폼 화면
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="p-4 flex items-center border-b border-gray-100">
        <Link href="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100">
          <ArrowLeft className="w-6 h-6 text-gray-700" />
        </Link>
        <h1 className="text-xl font-semibold ml-2 text-gray-900">회원가입</h1>
      </header>

      <div className="p-6 flex-1 flex flex-col">
        <form onSubmit={handleSignup} className="space-y-6 flex-1 flex flex-col">
          <div className="space-y-5 flex-1">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                아이디
              </label>
              <input
                type="text"
                value={id}
                onChange={(e) => setId(e.target.value.replace(/[^a-zA-Z0-9]/g, ""))} // 영문 숫자만 입력 허용
                disabled={isCountingDown}
                className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:border-transparent transition-all bg-gray-50 focus:bg-white disabled:opacity-50 ${
                  idStatus === "taken" 
                    ? "border-red-300 focus:ring-red-500" 
                    : idStatus === "available"
                    ? "border-green-300 focus:ring-green-500"
                    : "border-gray-200 focus:ring-green-500"
                }`}
                placeholder="사용할 아이디 (영문/숫자)"
              />
              {/* 중복 확인 안내 문구 */}
              <div className="min-h-[20px] mt-1 ml-1">
                {id.length > 0 && id.length < 3 && idStatus === "idle" && (
                  <p className="text-xs text-gray-500">아이디는 3글자 이상 입력해주세요.</p>
                )}
                {idStatus === "checking" && (
                  <p className="text-xs text-blue-500 animate-pulse">중복 확인 중...</p>
                )}
                {idStatus === "available" && (
                  <p className="text-xs text-green-600 font-medium">✓ 가입 가능한 아이디입니다.</p>
                )}
                {idStatus === "taken" && (
                  <p className="text-xs text-red-500 font-medium">이미 사용 중인 아이디입니다.</p>
                )}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                이름 (닉네임)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isCountingDown}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all bg-gray-50 focus:bg-white disabled:opacity-50"
                placeholder="홍길동"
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
                disabled={isCountingDown}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all bg-gray-50 focus:bg-white disabled:opacity-50"
                placeholder="6자리 이상"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                비밀번호 확인
              </label>
              <input
                type="password"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                disabled={isCountingDown}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all bg-gray-50 focus:bg-white disabled:opacity-50"
                placeholder="비밀번호를 다시 입력하세요"
              />
            </div>
          </div>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <div className="mt-8 pb-4">
            {/* 2. 회원가입 전체 칸보다 작은 "가입 완료 버튼" 내부에서 카운트다운 진행 */}
            {isCountingDown ? (
              <button
                type="button"
                disabled
                className="w-full bg-green-500 text-white font-black text-xl py-4 rounded-xl shadow-lg shadow-green-200 flex items-center justify-center gap-3 animate-pulse"
              >
                <svg className="w-6 h-6 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="15 45" strokeLinecap="round" />
                </svg>
                가입 완료 중... {countdown}
              </button>
            ) : (
              <button
                type="submit"
                className="w-full bg-green-600 text-white font-semibold py-4 rounded-xl hover:bg-green-700 active:bg-green-800 transition-colors shadow-lg shadow-green-200"
              >
                가입 완료
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

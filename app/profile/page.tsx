"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, updatePassword } from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import { ArrowLeft, Save, Key } from "lucide-react";
import UserAvatar from "../../components/UserAvatar";
import Link from "next/link";

export default function ProfilePage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState(""); // 고정된 가입 닉네임
  const [avatarName, setAvatarName] = useState(""); // DB에 저장된 아바타 이름
  const [newAvatarName, setNewAvatarName] = useState(""); // 입력 중인 아바타 이름
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  
  // 비밀번호 변경 상태
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push("/");
        return;
      }
      setUserId(user.uid);
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUserName(data.name);
          // 아바타 이름이 설정되어 있지 않으면 닉네임의 앞 2글자를 기본값으로 사용
          const currentAvatar = data.avatarName || data.name.substring(0, 2);
          setAvatarName(currentAvatar);
          setNewAvatarName(currentAvatar);
        } else {
          const emailName = (user.email || "").split("@")[0];
          setUserName(emailName);
          setAvatarName(emailName.substring(0, 2));
          setNewAvatarName(emailName.substring(0, 2));
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  const handleSave = async () => {
    if (!newAvatarName.trim()) {
      setMessage("아바타 이름을 한 글자 이상 입력해주세요.");
      return;
    }
    if (!userId) return;

    setSaving(true);
    setMessage("");
    try {
      // 닉네임(name)은 건드리지 않고, 아바타 이름(avatarName)만 DB에 업데이트
      await updateDoc(doc(db, "users", userId), {
        avatarName: newAvatarName.trim()
      });
      setAvatarName(newAvatarName.trim());
      setMessage("아바타 이름이 성공적으로 변경되었습니다!");
    } catch (error) {
      console.error(error);
      setMessage("변경 중 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setPasswordMsg("비밀번호는 6자리 이상이어야 합니다.");
      return;
    }
    
    if (newPassword !== newPasswordConfirm) {
      setPasswordMsg("비밀번호가 일치하지 않습니다.");
      return;
    }
    
    if (auth.currentUser) {
      try {
        await updatePassword(auth.currentUser, newPassword);
        setPasswordMsg("비밀번호가 성공적으로 변경되었습니다.");
        setNewPassword("");
        setNewPasswordConfirm("");
      } catch (error: any) {
        console.error(error);
        if (error.code === 'auth/requires-recent-login') {
          setPasswordMsg("보안을 위해 로그아웃 후 다시 로그인해야 변경 가능합니다.");
        } else {
          setPasswordMsg("비밀번호 변경 중 오류가 발생했습니다.");
        }
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white px-4 py-4 flex items-center border-b border-gray-100 sticky top-0 z-10 shadow-sm">
        <Link href="/main" className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-6 h-6 text-gray-700" />
        </Link>
        <h1 className="text-xl font-bold text-gray-900 ml-2">내 정보 설정</h1>
      </header>

      <main className="p-6 flex-1 flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center">
          <div className="mb-6 relative group">
            <UserAvatar name={newAvatarName || avatarName} size="lg" />
            <div className="absolute -bottom-2 -right-2 bg-white rounded-full p-1 shadow-md">
              <div className="bg-green-100 text-green-600 rounded-full w-8 h-8 flex items-center justify-center">
                ✏️
              </div>
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-gray-900">{userName}</h2>
          <p className="text-sm text-gray-400 mb-8 mt-1">가입 닉네임 (변경 불가)</p>

          <div className="w-full space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                아바타 전용 이름 (최대 2글자)
              </label>
              <input
                type="text"
                value={newAvatarName}
                onChange={(e) => setNewAvatarName(e.target.value)}
                maxLength={2}
                className="w-full px-4 py-4 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all bg-gray-50 focus:bg-white text-center font-bold text-2xl text-gray-800 placeholder:text-gray-400"
                placeholder="입력"
              />
              <p className="text-xs text-gray-500 mt-3 text-center bg-gray-50 p-2 rounded-lg">
                💡 동그란 아이콘 안에 쏙 들어갈 <strong>1~2글자</strong>만 입력해주세요. (예: 대장, TJ)
              </p>
            </div>

            {message && (
              <div className={`p-4 rounded-xl text-sm text-center font-semibold mt-4 ${message.includes("성공") ? "bg-green-50 text-green-600 border border-green-200" : "bg-red-50 text-red-600 border border-red-200"}`}>
                {message}
              </div>
            )}

            <button
              onClick={handleSave}
              disabled={saving || newAvatarName === avatarName || !newAvatarName.trim()}
              className="w-full bg-green-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-green-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-green-200 mt-6 active:scale-95"
            >
              <Save className="w-5 h-5" />
              {saving ? "저장 중..." : "아바타 이름 저장하기"}
            </button>
          </div>

          {/* 구분선 */}
          <div className="w-full h-px bg-gray-100 my-8"></div>

          {/* 비밀번호 변경 영역 */}
          <div className="w-full space-y-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-4">
              <Key className="w-5 h-5 text-blue-500" />
              비밀번호 변경
            </h3>
            
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  새 비밀번호
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 focus:bg-white text-gray-800 placeholder:text-gray-400"
                  placeholder="새로운 6자리 이상 비밀번호"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  새 비밀번호 확인
                </label>
                <input
                  type="password"
                  value={newPasswordConfirm}
                  onChange={(e) => setNewPasswordConfirm(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 focus:bg-white text-gray-800 placeholder:text-gray-400"
                  placeholder="비밀번호를 다시 한 번 입력해주세요"
                />
              </div>
              
              {passwordMsg && (
                <div className={`p-3 rounded-xl text-sm text-center font-semibold mt-2 ${passwordMsg.includes('성공') ? 'bg-blue-50 text-blue-600 border border-blue-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
                  {passwordMsg}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 mt-2 active:scale-95"
              >
                새 비밀번호 저장
              </button>
            </form>
          </div>

        </div>
      </main>
    </div>
  );
}

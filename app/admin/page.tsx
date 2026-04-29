"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, updatePassword } from "firebase/auth";
import { collection, getDocs, doc, deleteDoc } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import { ShieldAlert, Users, Activity, Settings, LogOut, Trash2, Key, ChevronRight, User } from "lucide-react";

type UserData = {
  id: string; // doc id (uid)
  userId: string;
  name: string;
  role: string;
  createdAt: string;
};

export default function AdminPage() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"dashboard" | "users" | "settings">("dashboard");
  const router = useRouter();

  // 사용자 삭제 모달 상태
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 설정 탭 (비밀번호 변경) 상태
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push("/");
        return;
      }

      if (user.email !== "admin@campingbibeer.com") {
        alert("관리자 권한이 없습니다.");
        router.push("/main");
        return;
      }

      fetchUsers();
    });

    return () => unsubscribe();
  }, [router]);

  const fetchUsers = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "users"));
      const usersData: UserData[] = [];
      querySnapshot.forEach((doc) => {
        usersData.push({ id: doc.id, ...doc.data() } as UserData);
      });
      // 최신 가입자 순으로 정렬
      usersData.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setUsers(usersData);
    } catch (error: any) {
      console.error("Error fetching users:", error);
      if (error.code === 'permission-denied') {
        alert("데이터베이스 권한 오류! 파이어베이스 콘솔 -> Firestore Database -> 규칙(Rules) 탭에서 'allow read, write: if true;' 로 변경하고 게시해주세요.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/");
  };

  const executeDeleteUser = async () => {
    if (!userToDelete) return;
    
    setIsDeleting(true);
    try {
      // 1. API 서버를 호출하여 파이어베이스 Authentication(로그인 계정) 완전 삭제
      const response = await fetch(`/api/users/${userToDelete}`, {
        method: "DELETE",
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "로그인 계정 삭제 실패");
      }

      // 2. Firestore Database(상세 정보) 문서 삭제
      await deleteDoc(doc(db, "users", userToDelete));
      
      // 3. UI 업데이트
      setUsers(users.filter(u => u.id !== userToDelete));
      setUserToDelete(null); // 모달 닫기
    } catch (e) {
      console.error("Delete user error:", e);
      alert("삭제 중 오류가 발생했습니다: " + (e as Error).message);
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    if (!userToDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setUserToDelete(null);
      } else if (e.key === "Enter" && !e.isComposing && !isDeleting) {
        e.preventDefault();
        executeDeleteUser();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [userToDelete, isDeleting]);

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
      } catch (e: any) {
        console.error(e);
        if (e.code === 'auth/requires-recent-login') {
          setPasswordMsg("보안을 위해 로그아웃 후 다시 로그인해야 비밀번호를 변경할 수 있습니다.");
        } else {
          setPasswordMsg("비밀번호 변경 중 오류가 발생했습니다.");
        }
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col max-w-md mx-auto shadow-2xl relative">
      {/* 모바일 헤더 */}
      <header className="bg-slate-800 px-6 py-4 flex justify-between items-center border-b border-slate-700 sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-red-400" />
          <h1 className="text-xl font-bold text-white">관리자 센터</h1>
        </div>
        <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-700 transition-colors">
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      {/* 상단 탭 네비게이션 */}
      <div className="flex bg-slate-800 px-2 overflow-x-auto no-scrollbar border-b border-slate-700">
        {[
          { id: "dashboard", label: "대시보드" },
          { id: "users", label: "사용자 관리" },
          { id: "settings", label: "내 정보" }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 px-4 py-4 whitespace-nowrap text-sm font-semibold transition-all ${
              activeTab === tab.id ? "border-b-2 border-blue-500 text-blue-400" : "border-b-2 border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <main className="p-6 pb-20 space-y-6 flex-1 overflow-y-auto">
        
        {/* ================= 대시보드 탭 ================= */}
        {activeTab === "dashboard" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 shadow-lg">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-blue-500/20 rounded-lg">
                    <Users className="w-5 h-5 text-blue-400" />
                  </div>
                  <h2 className="text-sm font-medium text-slate-400">총 사용자</h2>
                </div>
                <p className="text-3xl font-bold text-white">{users.length} <span className="text-base font-normal text-slate-500">명</span></p>
              </div>

              <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 shadow-lg">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-green-500/20 rounded-lg">
                    <Activity className="w-5 h-5 text-green-400" />
                  </div>
                  <h2 className="text-sm font-medium text-slate-400">활성 상태</h2>
                </div>
                <p className="text-3xl font-bold text-white">정상</p>
              </div>
            </div>

            <div className="mt-6 bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden shadow-lg">
              <div className="p-4 border-b border-slate-700 flex items-center justify-between">
                <h2 className="font-semibold text-white">시스템 관리</h2>
                <Settings className="w-5 h-5 text-slate-400" />
              </div>
              <div className="p-2">
                {["장비 DB 업데이트", "신규 캠핑장 등록", "공지사항 작성", "사용자 문의 처리"].map((item, idx) => (
                  <button key={idx} className="w-full text-left px-4 py-4 text-slate-300 hover:bg-slate-700 rounded-lg transition-colors flex justify-between items-center group">
                    {item}
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-blue-400 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= 사용자 관리 탭 ================= */}
        {activeTab === "users" && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <h2 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-400" />
              가입된 사용자 목록 ({users.length}명)
            </h2>
            
            {users.length === 0 ? (
              <div className="text-center p-8 bg-slate-800 rounded-2xl text-slate-400 border border-slate-700 border-dashed">
                <p>아직 등록된 사용자가 없습니다.</p>
                <p className="text-xs mt-2 text-slate-500 bg-slate-900 p-3 rounded-lg mt-4">
                  💡 팁: 총 사용자가 0명으로 뜬다면 Firestore Database가 활성화되지 않았거나 과거의 데이터일 수 있습니다. 새로 가입테스트를 진행해 보세요!
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {users.map(u => (
                  <div key={u.id} className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex justify-between items-center shadow-md">
                    <div>
                      <p className="font-bold text-white flex items-center gap-2 text-lg">
                        {u.name} 
                        {u.role === "admin" && <span className="bg-red-500/20 text-red-400 text-xs px-2 py-0.5 rounded-full font-medium border border-red-500/30">관리자</span>}
                      </p>
                      <p className="text-sm text-slate-400 mt-1">아이디: {u.userId}</p>
                      <p className="text-xs text-slate-500 mt-1">가입일: {new Date(u.createdAt).toLocaleDateString()}</p>
                    </div>
                    {u.role !== "admin" && (
                      <button 
                        onClick={() => setUserToDelete(u.id)} 
                        className="p-3 bg-slate-900/50 text-slate-500 rounded-lg hover:bg-red-500/20 hover:text-red-400 transition-colors border border-slate-700"
                        title="사용자 정보 삭제"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= 내 정보 (설정) 탭 ================= */}
        {activeTab === "settings" && (
          <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center gap-3 mb-6 border-b border-slate-700 pb-4">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Key className="w-5 h-5 text-blue-400" />
              </div>
              <h2 className="text-lg font-bold text-white">비밀번호 변경</h2>
            </div>
            
            <form onSubmit={handleChangePassword} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">새로운 관리자 비밀번호</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-600"
                  placeholder="새로운 6자리 이상 비밀번호 입력"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">새로운 비밀번호 확인</label>
                <input
                  type="password"
                  value={newPasswordConfirm}
                  onChange={(e) => setNewPasswordConfirm(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-600"
                  placeholder="비밀번호를 다시 한 번 입력해주세요"
                />
              </div>
              
              {passwordMsg && (
                <div className={`p-3 rounded-lg text-sm ${passwordMsg.includes('성공') ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                  {passwordMsg}
                </div>
              )}

              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl transition-colors mt-4 shadow-lg shadow-blue-900/20">
                비밀번호 저장하기
              </button>
            </form>
          </div>
        )}
      </main>

      {/* 커스텀 삭제 확인 모달 */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6 text-red-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">사용자 영구 삭제</h3>
            <p className="text-sm text-slate-400 mb-6">
              정말 이 사용자를 삭제하시겠습니까?<br/><br/>
              로그인 아이디 및 상세 정보가 모두 영구 삭제되며, 삭제 후에는 동일한 아이디로 다시 회원가입할 수 있게 됩니다.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setUserToDelete(null)}
                disabled={isDeleting}
                className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                취소
              </button>
              <button 
                onClick={executeDeleteUser}
                disabled={isDeleting}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center disabled:opacity-50"
              >
                {isDeleting ? (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeDasharray="15 45" strokeLinecap="round" />
                    </svg>
                    삭제 중...
                  </span>
                ) : (
                  "영구 삭제"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { auth } from "../../../lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import Link from "next/link";
import { 
  Users, 
  Calendar, 
  Music, 
  FileText, 
  CheckSquare, 
  Clock,
  LogOut,
  Bell,
  Settings,
  ChevronRight
} from "lucide-react";

export default function MusicDashboard() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUserEmail(user.email);
        setIsLoading(false);
      } else {
        router.push("/");
      }
    });

    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/");
    } catch (error) {
      console.error("로그아웃 오류:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  const menuItems = [
    { id: 'students', name: '레슨생 관리', icon: Users, color: 'bg-blue-100 text-blue-600', description: '개인 레슨생 정보 및 연락처' },
    { id: 'timetable', name: '시간표 관리', icon: Clock, color: 'bg-purple-100 text-purple-600', description: '주간 레슨 시간표' },
    { id: 'schedule', name: '일정 조율', icon: Calendar, color: 'bg-pink-100 text-pink-600', description: '보강 및 일정 변경' },
    { id: 'scores', name: '악보 공유', icon: Music, color: 'bg-yellow-100 text-yellow-600', description: '악보 업로드 및 관리' },
    { id: 'logs', name: '레슨 일지', icon: FileText, color: 'bg-green-100 text-green-600', description: '학생별 레슨 내용 기록' },
    { id: 'attendance', name: '출석부', icon: CheckSquare, color: 'bg-orange-100 text-orange-600', description: '출결 현황 및 통계' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-0">
      {/* Header */}
      <header className="bg-white px-6 py-4 flex items-center justify-between shadow-sm sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-200">
            <Music className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">레슨 노트</h1>
            <p className="text-xs text-gray-500 font-medium">프리랜서 강사 전용</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="p-2 text-gray-400 hover:text-purple-600 transition-colors relative">
            <Bell className="w-6 h-6" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>
          <div className="w-10 h-10 bg-gradient-to-tr from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold shadow-md">
            {userEmail?.charAt(0).toUpperCase() || 'T'}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-3xl p-6 text-white shadow-xl shadow-purple-200">
          <h2 className="text-2xl font-bold mb-2">안녕하세요, 선생님! 🎵</h2>
          <p className="text-purple-100 mb-6">오늘도 즐거운 레슨 되세요. 오늘 예정된 레슨은 3건입니다.</p>
          
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-white p-3 rounded-full text-purple-600">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold text-lg">다음 레슨: 김지민 학생</p>
                <p className="text-purple-100 text-sm">오후 2:00 - 피아노 기초 (45분)</p>
              </div>
            </div>
            <button className="px-4 py-2 bg-white text-purple-600 rounded-xl font-semibold text-sm hover:bg-purple-50 transition-colors">
              준비하기
            </button>
          </div>
        </div>

        {/* Quick Menu */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">주요 메뉴</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {menuItems.map((item) => (
              <button 
                key={item.id}
                onClick={() => router.push(`/music/${item.id}`)}
                className="bg-white p-5 rounded-3xl border border-gray-100 hover:border-purple-200 hover:shadow-lg hover:shadow-purple-100 transition-all text-left group"
              >
                <div className={`${item.color} w-12 h-12 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <item.icon className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-gray-900 mb-1">{item.name}</h4>
                <p className="text-xs text-gray-500 line-clamp-1">{item.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Activity / Schedule */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">오늘의 일정</h3>
            <button className="text-purple-600 text-sm font-medium flex items-center">
              전체보기 <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
            {[
              { time: '14:00', name: '김지민', type: '피아노 기초', status: '예정' },
              { time: '16:00', name: '이도현', type: '화성학', status: '예정' },
              { time: '18:30', name: '박서연', type: '재즈 피아노', status: '보강' },
            ].map((schedule, idx) => (
              <div key={idx} className={`p-5 flex items-center justify-between ${idx !== 2 ? 'border-b border-gray-50' : ''}`}>
                <div className="flex items-center gap-4">
                  <div className="w-14 text-center">
                    <p className="font-bold text-gray-900">{schedule.time}</p>
                  </div>
                  <div className="w-px h-10 bg-gray-200"></div>
                  <div>
                    <p className="font-bold text-gray-900">{schedule.name}</p>
                    <p className="text-sm text-gray-500">{schedule.type}</p>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                  schedule.status === '예정' ? 'bg-purple-100 text-purple-600' : 'bg-pink-100 text-pink-600'
                }`}>
                  {schedule.status}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Logout button at the bottom for demo purposes */}
      <div className="max-w-5xl mx-auto px-6 pb-8">
        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-4 text-gray-500 font-medium hover:text-red-500 transition-colors border border-gray-200 rounded-2xl bg-white"
        >
          <LogOut className="w-5 h-5" />
          로그아웃
        </button>
      </div>
    </div>
  );
}

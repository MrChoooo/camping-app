"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, collection, query, where, getDocs, deleteDoc } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import { Tent, Package, Gamepad2, Compass, LogOut, User, CalendarDays, Info, Backpack, ChevronRight, MapPin } from "lucide-react";

import UserAvatar from "../../components/UserAvatar";

export default function MainPage() {
  const [userName, setUserName] = useState("");
  const [avatarName, setAvatarName] = useState("");
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<{id: string, message: string}[]>([]);
  const [myEquipments, setMyEquipments] = useState<{scheduleName: string, equipmentName: string, scheduleId: string}[]>([]);
  const [mySchedules, setMySchedules] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push("/");
        return;
      }

      const email = user.email || "";
      if (email.startsWith("admin@")) {
        router.push("/admin");
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUserName(data.name);
          setAvatarName(data.avatarName || data.name);
        } else {
          setUserName(email.split("@")[0]);
          setAvatarName(email.split("@")[0]);
        }

        // 새 알림 가져오기
        const q = query(collection(db, "notifications"), where("userId", "==", user.uid));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const notis = snap.docs.map(d => ({ id: d.id, message: d.data().message }));
          setNotifications(notis);
        }

        // 내가 참여 중인 일정 및 챙겨야 할 장비 가져오기
        const schedulesSnap = await getDocs(collection(db, "schedules"));
        const myItems: {scheduleName: string, equipmentName: string, scheduleId: string}[] = [];
        const upcomingSchedules: any[] = [];
        
        schedulesSnap.forEach(docSnap => {
          const data = docSnap.data();
          // 내가 참여자인 일정인지 확인
          if (data.participants && data.participants.some((p: any) => p.uid === user.uid)) {
            upcomingSchedules.push({ id: docSnap.id, ...data });

            // 장비가 등록되어 있는지 확인
            if (data.equipments) {
              data.equipments.forEach((eq: any) => {
                if (eq.broughtBy.uid === user.uid) {
                  myItems.push({
                    scheduleName: data.title,
                    equipmentName: eq.name,
                    scheduleId: docSnap.id
                  });
                }
              });
            }
          }
        });
        
        // 날짜순 정렬
        upcomingSchedules.sort((a, b) => a.date.localeCompare(b.date));
        setMySchedules(upcomingSchedules);
        setMyEquipments(myItems);

      } catch (error) {
        console.error("Error fetching user data:", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/");
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50">로딩중...</div>;
  }

  const menuItems = [
    { name: "일정 보기", icon: <CalendarDays className="w-8 h-8 text-blue-500" />, color: "bg-blue-50", desc: "다가오는 캠핑 및 이벤트", route: "/schedule" },
    { name: "게임 & 액티비티", icon: <Gamepad2 className="w-8 h-8 text-purple-500" />, color: "bg-purple-50", desc: "캠핑장에서 할 수 있는 게임" },
    { name: "캠핑장 찾기", icon: <Compass className="w-8 h-8 text-green-500" />, color: "bg-green-50", desc: "주변 캠핑장 검색" },
    { name: "내 정보", icon: <User className="w-8 h-8 text-orange-500" />, color: "bg-orange-50", desc: "프로필 및 설정", route: "/profile" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white px-6 py-5 rounded-b-3xl shadow-sm border-b border-gray-100 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <UserAvatar name={avatarName} size="md" />
          <div>
            <p className="text-sm text-gray-500">환영합니다!</p>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              {userName}님 <Tent className="w-5 h-5 text-green-600" />
            </h1>
          </div>
        </div>
        <button onClick={handleLogout} className="p-2 text-gray-400 hover:text-red-500 rounded-full hover:bg-red-50 transition-colors">
          <LogOut className="w-6 h-6" />
        </button>
      </header>

      <main className="p-6">
        {/* 나의 캠핑 일정 (가로 스크롤 카드) */}
        {mySchedules.length > 0 && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 px-1">나의 캠핑 일정</h2>
            <div className={`flex gap-4 overflow-x-auto pb-4 snap-x pl-1 hide-scrollbar ${mySchedules.length > 1 ? 'pr-4 -mr-6' : ''}`}>
              {mySchedules.map((sched, idx) => {
                const schedEquipments = myEquipments.filter(eq => eq.scheduleId === sched.id);
                return (
                  <div 
                    key={sched.id} 
                    onClick={() => router.push(`/schedule/${sched.id}`)}
                    className={`bg-blue-600 rounded-3xl p-5 text-white shadow-lg shadow-blue-200 snap-center cursor-pointer active:scale-[0.98] transition-transform relative overflow-hidden shrink-0 flex flex-col ${mySchedules.length === 1 ? 'w-full' : 'w-[85vw] max-w-[300px]'}`}
                  >
                    <div className="relative z-10 flex-1">
                      <div className="flex items-center gap-1.5 text-blue-200 text-xs font-semibold mb-2">
                        <CalendarDays className="w-3.5 h-3.5" />
                        {sched.date} <span className="font-normal opacity-80">({sched.tripType || "1박 2일"})</span>
                      </div>
                      <h3 className="text-[17px] font-bold mb-4 pr-6 leading-tight truncate">{sched.title}</h3>
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5 text-xs bg-blue-700/50 w-fit px-2.5 py-1.5 rounded-lg border border-blue-500/50">
                          <MapPin className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                          <span className="truncate max-w-[180px]">{sched.location} {sched.siteName && `(${sched.siteName})`}</span>
                        </div>
                        {sched.checkInTime && (
                          <div className="flex items-center gap-1.5 text-xs bg-blue-700/50 w-fit px-2.5 py-1.5 rounded-lg border border-blue-500/50">
                            <Tent className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                            <span>입실: {sched.checkInTime}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {schedEquipments.length > 0 && (
                      <div className="relative z-10 mt-5 pt-4 border-t border-blue-500/50">
                        <div className="flex items-center gap-1.5 text-blue-200 text-[11px] font-bold mb-2">
                          <Backpack className="w-3 h-3" />
                          내가 챙길 장비
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {schedEquipments.map((eq, i) => (
                            <span key={i} className="text-[12px] font-bold text-blue-700 bg-white/95 shadow-sm px-3 py-1.5 rounded-full tracking-tight">
                              {eq.equipmentName}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <Tent className="w-24 h-24 text-blue-500 absolute -right-4 -bottom-4 opacity-40 rotate-12 pointer-events-none" />
                  </div>
                );
              })}
            </div>
            
            <style jsx>{`
              .hide-scrollbar::-webkit-scrollbar {
                display: none;
              }
              .hide-scrollbar {
                -ms-overflow-style: none;
                scrollbar-width: none;
              }
            `}</style>
          </div>
        )}

        <h2 className="text-lg font-semibold text-gray-800 mb-4 px-1">빠른 메뉴</h2>
        <div className="grid grid-cols-2 gap-4">
          {menuItems.map((item, idx) => (
            <button 
              key={idx} 
              onClick={() => {
                if (item.route) router.push(item.route);
              }}
              className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center gap-3 hover:shadow-md transition-shadow active:scale-95 duration-200"
            >
              <div className={`p-4 rounded-full ${item.color}`}>
                {item.icon}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{item.name}</h3>
                <p className="text-xs text-gray-500 mt-1.5 break-keep leading-relaxed">{item.desc}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-8 bg-green-600 rounded-2xl p-6 text-white shadow-lg shadow-green-200 relative overflow-hidden">
          <div className="relative z-10">
            <h3 className="text-lg font-bold mb-1">이번 주말엔 떠나볼까요?</h3>
            <p className="text-green-100 text-sm mb-4">새로운 일정이 등록되었습니다.</p>
            <button 
              onClick={() => router.push("/schedule")}
              className="bg-white text-green-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-50 transition-colors shadow-sm active:scale-95"
            >
              둘러보기
            </button>
          </div>
          <Tent className="w-32 h-32 text-green-500 absolute -right-6 -bottom-6 opacity-50" />
        </div>
      </main>

      {/* 알림 커스텀 팝업 (모달) */}
      {notifications.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 relative">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <Info className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">새로운 알림</h3>
            <div className="space-y-3 mb-6 max-h-[40vh] overflow-y-auto">
              {notifications.map(n => (
                <div key={n.id} className="text-sm text-gray-700 bg-gray-50 p-4 rounded-xl border border-gray-100 leading-relaxed font-medium">
                  {n.message}
                </div>
              ))}
            </div>
            <button 
              onClick={() => {
                // 알림 확인 후 DB에서 삭제
                notifications.forEach(async (n) => {
                  try {
                    await deleteDoc(doc(db, "notifications", n.id));
                  } catch (e) {
                    console.error("알림 삭제 오류:", e);
                  }
                });
                setNotifications([]);
              }}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-200 active:scale-95"
            >
              확인했습니다
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

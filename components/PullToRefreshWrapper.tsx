"use client";

import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

export default function PullToRefreshWrapper({ children }: { children: React.ReactNode }) {
  const [startY, setStartY] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const THRESHOLD = 50; // 최대 깊이를 반으로 줄임

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let refreshTimer: NodeJS.Timeout;
    let wheelTimeout: NodeJS.Timeout;

    const triggerRefresh = () => {
      setIsRefreshing(true);
      setPullDistance(50); 
      setIsPulling(false);
      
      setTimeout(() => {
        window.location.reload();
      }, 300);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY === 0) {
        setStartY(e.touches[0].clientY);
        setIsPulling(true);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isPulling || window.scrollY > 0) {
        setIsPulling(false);
        setPullDistance(0);
        return;
      }

      const currentY = e.touches[0].clientY;
      const distance = currentY - startY;

      if (distance > 0) {
        if (e.cancelable) {
          e.preventDefault();
        }
        
        // 최대 내려가는 깊이를 70(50 + 20)으로 제한 (기존 130의 약 절반)
        const pull = Math.min(distance * 0.5, THRESHOLD + 20);
        setPullDistance(pull);

        // 사용자가 요청한 "1초 이상 쭉 당겼을 때" 자동 새로고침 트리거
        if (pull >= THRESHOLD && !isRefreshing) {
          clearTimeout(refreshTimer);
          refreshTimer = setTimeout(() => {
            triggerRefresh();
          }, 400); // 1초 -> 0.4초로 확 줄임 (쭉 당기고 조금만 유지해도 바로 새로고침)
        } else {
          clearTimeout(refreshTimer);
        }
      } else {
        setPullDistance(0);
      }
    };

    const handleTouchEnd = () => {
      clearTimeout(refreshTimer);
      if (!isPulling) return;
      setIsPulling(false);
      
      // 손을 뗐을 때 임계치를 넘었다면 바로 새로고침
      if (pullDistance >= THRESHOLD && !isRefreshing) {
        triggerRefresh();
      } else if (!isRefreshing) {
        setPullDistance(0);
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (isRefreshing || window.scrollY > 0) return;

      if (e.deltaY < 0) { // 위로 휠 스크롤 (당기기)
        if (!isPulling) setIsPulling(true);
        if (e.cancelable) e.preventDefault();

        setPullDistance(prev => {
          const distance = Math.min(prev - e.deltaY * 0.4, THRESHOLD + 20);
          
          if (distance >= THRESHOLD && !isRefreshing) {
            clearTimeout(refreshTimer);
            refreshTimer = setTimeout(() => triggerRefresh(), 400);
          }
          return distance;
        });

        // 휠 멈춤(손 뗌) 감지
        clearTimeout(wheelTimeout);
        wheelTimeout = setTimeout(() => {
          setPullDistance(prev => {
            if (prev >= THRESHOLD && !isRefreshing) {
              triggerRefresh();
              return prev; 
            }
            setIsPulling(false);
            return 0;
          });
        }, 150);
      } else {
        // 아래로 스크롤 (정상)
        setIsPulling(false);
        setPullDistance(0);
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd);
    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      clearTimeout(refreshTimer);
      clearTimeout(wheelTimeout);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('wheel', handleWheel);
    };
  }, [isPulling, startY, pullDistance, isRefreshing]);

  return (
    <div ref={containerRef} className="relative min-h-screen bg-gray-100 flex justify-center w-full">
      {/* 당겨서 새로고침 인디케이터 (상단 백그라운드에 고정) */}
      <div className="absolute top-0 w-full max-w-md h-16 flex items-center justify-center z-0">
        <RefreshCw 
          className={`w-5 h-5 transition-colors duration-200 ${pullDistance >= THRESHOLD ? 'text-blue-600' : 'text-gray-400'} ${isRefreshing ? 'animate-spin text-blue-600' : ''}`}
          style={{
            transform: isRefreshing ? 'none' : `rotate(${pullDistance * 3}deg)`,
            opacity: Math.min(pullDistance / 30, 1)
          }}
        />
      </div>

      {/* 컨텐츠 래퍼 (아래로 밀려나면서 인디케이터를 노출시킴) */}
      <div 
        className="w-full max-w-md bg-white shadow-xl overflow-hidden relative z-10"
        style={{ 
          transform: `translateY(${isRefreshing ? 50 : isPulling ? pullDistance : 0}px)`,
          transition: isPulling ? 'none' : 'transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
        }}
      >
        {children}
      </div>
    </div>
  );
}
